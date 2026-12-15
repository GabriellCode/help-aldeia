package com.helpaldeia.api.service;

import com.helpaldeia.api.common.BusinessRuleException;
import com.helpaldeia.api.common.ResourceNotFoundException;
import com.helpaldeia.api.domain.entity.Review;
import com.helpaldeia.api.domain.entity.ServiceRecord;
import com.helpaldeia.api.domain.enums.ServiceRecordStatus;
import com.helpaldeia.api.dto.WorkflowDtos;
import com.helpaldeia.api.repository.ReviewRepository;
import com.helpaldeia.api.repository.ServiceRecordRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class ReviewService {

    private final ServiceRecordRepository serviceRecordRepository;
    private final ReviewRepository reviewRepository;

    public ReviewService(ServiceRecordRepository serviceRecordRepository, ReviewRepository reviewRepository) {
        this.serviceRecordRepository = serviceRecordRepository;
        this.reviewRepository = reviewRepository;
    }

    /**
     * Regra de negócio crítica:
     * Somente quem concluiu um atendimento pode avaliar, e cada atendimento recebe exatamente uma avaliação.
     */
    @Transactional
    public Review submitReview(UUID clientId, WorkflowDtos.CreateReviewRequest request) {
        ServiceRecord record = serviceRecordRepository.findById(request.serviceRecordId())
                .orElseThrow(() -> new ResourceNotFoundException("Registro de atendimento não encontrado."));

        if (!record.getClient().getId().equals(clientId)) {
            throw new BusinessRuleException("Apenas o cliente participante deste atendimento pode avaliá-lo.");
        }
        if (record.getStatus() != ServiceRecordStatus.COMPLETED) {
            throw new BusinessRuleException("A avaliação só é liberada após a conclusão do atendimento.");
        }
        if (reviewRepository.existsByServiceRecordId(record.getId())) {
            throw new BusinessRuleException("Este atendimento já foi avaliado.");
        }

        Review review = new Review();
        review.setServiceRecord(record);
        review.setClient(record.getClient());
        review.setProvider(record.getProvider());
        review.setRating(request.rating());
        review.setComment(request.comment());
        return reviewRepository.save(review);
    }
}
