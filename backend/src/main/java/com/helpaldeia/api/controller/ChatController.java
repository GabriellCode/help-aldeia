package com.helpaldeia.api.controller;

import com.helpaldeia.api.common.ApiResponse;
import com.helpaldeia.api.common.BusinessRuleException;
import com.helpaldeia.api.common.ResourceNotFoundException;
import com.helpaldeia.api.domain.entity.Conversation;
import com.helpaldeia.api.domain.entity.Message;
import com.helpaldeia.api.domain.entity.Profile;
import com.helpaldeia.api.domain.entity.ServiceRecord;
import com.helpaldeia.api.domain.enums.ServiceRecordStatus;
import com.helpaldeia.api.dto.WorkflowDtos;
import com.helpaldeia.api.repository.*;
import com.helpaldeia.api.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/v1/conversations")
public class ChatController {

    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final UserRepository userRepository;
    private final ProfileRepository profileRepository;
    private final ServiceRecordRepository serviceRecordRepository;
    private final ReviewRepository reviewRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public ChatController(
            ConversationRepository conversationRepository,
            MessageRepository messageRepository,
            UserRepository userRepository,
            ProfileRepository profileRepository,
            ServiceRecordRepository serviceRecordRepository,
            ReviewRepository reviewRepository,
            SimpMessagingTemplate messagingTemplate
    ) {
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.serviceRecordRepository = serviceRecordRepository;
        this.reviewRepository = reviewRepository;
        this.messagingTemplate = messagingTemplate;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ApiResponse<Map<String, Object>> startOrGetConversation(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody WorkflowDtos.StartConversationRequest request
    ) {
        Profile provider = profileRepository.findById(request.providerProfileId())
                .orElseThrow(() -> new ResourceNotFoundException("Prestador não encontrado."));

        if (provider.getUser().getId().equals(principal.id())) {
            throw new BusinessRuleException("Você não pode iniciar uma conversa com seu próprio perfil.");
        }

        Conversation conversation = conversationRepository
                .findByClientIdAndProviderId(principal.id(), provider.getId())
                .orElseGet(() -> {
                    Conversation created = new Conversation();
                    created.setClient(userRepository.getReferenceById(principal.id()));
                    created.setProvider(provider);
                    provider.setContactClicks(provider.getContactClicks() + 1);
                    profileRepository.save(provider);
                    return conversationRepository.save(created);
                });

        return ApiResponse.ok(Map.of(
                "conversationId", conversation.getId(),
                "providerId", provider.getId()
        ));
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ApiResponse<List<Map<String, Object>>> listConversations(@AuthenticationPrincipal UserPrincipal principal) {
        Map<UUID, Conversation> unique = new LinkedHashMap<>();
        conversationRepository.findByClientIdOrderByUpdatedAtDesc(principal.id())
                .forEach(c -> unique.put(c.getId(), c));

        profileRepository.findByUserId(principal.id()).ifPresent(myProfile ->
                conversationRepository.findByProviderIdOrderByUpdatedAtDesc(myProfile.getId())
                        .forEach(c -> unique.putIfAbsent(c.getId(), c))
        );

        List<Conversation> sorted = new ArrayList<>(unique.values());
        sorted.sort(Comparator.comparing(Conversation::getUpdatedAt).reversed());

        List<Map<String, Object>> result = new ArrayList<>();
        for (Conversation c : sorted) {
            boolean iAmClient = c.getClient().getId().equals(principal.id());
            List<Message> msgs = messageRepository.findByConversationIdOrderBySentAtAsc(c.getId());
            Message last = msgs.isEmpty() ? null : msgs.get(msgs.size() - 1);

            String otherName = iAmClient ? c.getProvider().getDisplayName() : c.getClient().getName();
            String otherSubtitle = iAmClient
                    ? ((c.getProvider().getSpecialty() != null ? c.getProvider().getSpecialty() : "Prestador") + ", " + c.getProvider().getCity())
                    : "Cliente";
            String otherAvatar = iAmClient ? c.getProvider().getAvatarUrl() : null;

            Optional<ServiceRecord> latestRecord = serviceRecordRepository.findFirstByConversationIdOrderByCreatedAtDesc(c.getId());
            Map<String, Object> recordMap = null;
            if (latestRecord.isPresent()) {
                ServiceRecord sr = latestRecord.get();
                recordMap = new LinkedHashMap<>();
                recordMap.put("id", sr.getId());
                recordMap.put("status", sr.getStatus().name());
                recordMap.put("clientConfirmed", sr.getClientConfirmedAt() != null);
                recordMap.put("providerConfirmed", sr.getProviderConfirmedAt() != null);
                recordMap.put("alreadyReviewed", reviewRepository.existsByServiceRecordId(sr.getId()));
            }

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("conversationId", c.getId());
            item.put("providerId", c.getProvider().getId());
            item.put("otherPartyName", otherName);
            item.put("otherPartySubtitle", otherSubtitle);
            item.put("otherPartyAvatarUrl", otherAvatar);
            item.put("myRole", iAmClient ? "CLIENT" : "PROVIDER");
            item.put("lastMessage", last != null ? last.getContent() : "Conversa iniciada");
            item.put("lastMessageAt", last != null ? last.getSentAt() : c.getUpdatedAt());
            item.put("serviceRecord", recordMap);
            result.add(item);
        }

        return ApiResponse.ok(result);
    }

    @GetMapping("/{conversationId}/messages")
    @Transactional(readOnly = true)
    public ApiResponse<List<WorkflowDtos.MessageResponse>> getMessages(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID conversationId
    ) {
        Conversation conversation = requireParticipant(conversationId, principal.id());
        var messages = messageRepository.findByConversationIdOrderBySentAtAsc(conversation.getId()).stream()
                .map(m -> new WorkflowDtos.MessageResponse(
                        m.getId(),
                        conversationId,
                        m.getSender().getId(),
                        m.getSender().getName(),
                        m.getContent(),
                        m.getSentAt()
                ))
                .toList();
        return ApiResponse.ok(messages);
    }

    @PostMapping("/{conversationId}/messages")
    @Transactional
    public ApiResponse<WorkflowDtos.MessageResponse> sendMessage(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID conversationId,
            @Valid @RequestBody WorkflowDtos.SendMessageRequest request
    ) {
        Conversation conversation = requireParticipant(conversationId, principal.id());
        var sender = userRepository.findById(principal.id())
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado."));

        Message message = new Message();
        message.setConversation(conversation);
        message.setSender(sender);
        message.setContent(request.content().trim());
        message = messageRepository.save(message);

        conversation.setUpdatedAt(Instant.now());
        conversationRepository.save(conversation);

        var response = new WorkflowDtos.MessageResponse(
                message.getId(),
                conversationId,
                sender.getId(),
                sender.getName(),
                message.getContent(),
                message.getSentAt()
        );
        messagingTemplate.convertAndSend("/topic/conversations/" + conversationId, response);
        return ApiResponse.ok(response);
    }

    /**
     * Regra de negócio 6.1 (Opção A):
     * Cliente e prestador confirmam a conclusão do atendimento na conversa;
     * somente após ambas as confirmações o status passa a COMPLETED e libera avaliação única.
     */
    @PostMapping("/{conversationId}/complete")
    @Transactional
    public ApiResponse<Map<String, Object>> confirmCompletion(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID conversationId,
            @RequestBody(required = false) WorkflowDtos.CompleteServiceRequest request
    ) {
        Conversation conversation = requireParticipant(conversationId, principal.id());
        boolean iAmClient = conversation.getClient().getId().equals(principal.id());

        ServiceRecord record = serviceRecordRepository
                .findFirstByConversationIdOrderByCreatedAtDesc(conversationId)
                .filter(sr -> sr.getStatus() == ServiceRecordStatus.PENDING_CONFIRMATION)
                .orElseGet(() -> {
                    ServiceRecord created = new ServiceRecord();
                    created.setConversation(conversation);
                    created.setClient(conversation.getClient());
                    created.setProvider(conversation.getProvider());
                    created.setServiceTitle(
                            request != null && request.serviceTitle() != null && !request.serviceTitle().isBlank()
                                    ? request.serviceTitle().trim()
                                    : (conversation.getProvider().getSpecialty() != null
                                        ? conversation.getProvider().getSpecialty()
                                        : "Atendimento contratado")
                    );
                    return created;
                });

        Instant now = Instant.now();
        if (iAmClient && record.getClientConfirmedAt() == null) {
            record.setClientConfirmedAt(now);
        } else if (!iAmClient && record.getProviderConfirmedAt() == null) {
            record.setProviderConfirmedAt(now);
        }

        if (record.getClientConfirmedAt() != null && record.getProviderConfirmedAt() != null) {
            record.setStatus(ServiceRecordStatus.COMPLETED);
            record.setCompletedAt(now);
        }

        record = serviceRecordRepository.save(record);

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("serviceRecordId", record.getId());
        data.put("status", record.getStatus().name());
        data.put("clientConfirmed", record.getClientConfirmedAt() != null);
        data.put("providerConfirmed", record.getProviderConfirmedAt() != null);
        data.put("completedAt", record.getCompletedAt());
        String msg = record.getStatus() == ServiceRecordStatus.COMPLETED
                ? "Atendimento concluído! A avaliação foi liberada para o cliente."
                : (iAmClient
                    ? "Confirmação registrada! Aguardando o prestador confirmar para liberar a avaliação."
                    : "Confirmação registrada! Aguardando o cliente confirmar para concluir o atendimento.");

        return ApiResponse.ok(msg, data);
    }

    private Conversation requireParticipant(UUID conversationId, UUID userId) {
        Conversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new ResourceNotFoundException("Conversa não encontrada."));
        boolean isClient = conversation.getClient().getId().equals(userId);
        boolean isProvider = conversation.getProvider().getUser().getId().equals(userId);
        if (!isClient && !isProvider) {
            throw new AccessDeniedException("Você não participa desta conversa.");
        }
        return conversation;
    }
}
