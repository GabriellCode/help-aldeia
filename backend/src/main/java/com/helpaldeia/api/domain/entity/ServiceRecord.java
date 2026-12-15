package com.helpaldeia.api.domain.entity;

import com.helpaldeia.api.domain.enums.ServiceRecordStatus;
import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "service_records")
public class ServiceRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "conversation_id", nullable = false)
    private Conversation conversation;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "client_id", nullable = false)
    private User client;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "provider_id", nullable = false)
    private Profile provider;

    @Column(name = "service_title", length = 160)
    private String serviceTitle;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ServiceRecordStatus status = ServiceRecordStatus.PENDING_CONFIRMATION;

    @Column(name = "client_confirmed_at")
    private Instant clientConfirmedAt;

    @Column(name = "provider_confirmed_at")
    private Instant providerConfirmedAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public UUID getId() { return id; }
    public Conversation getConversation() { return conversation; }
    public void setConversation(Conversation conversation) { this.conversation = conversation; }
    public User getClient() { return client; }
    public void setClient(User client) { this.client = client; }
    public Profile getProvider() { return provider; }
    public void setProvider(Profile provider) { this.provider = provider; }
    public String getServiceTitle() { return serviceTitle; }
    public void setServiceTitle(String serviceTitle) { this.serviceTitle = serviceTitle; }
    public ServiceRecordStatus getStatus() { return status; }
    public void setStatus(ServiceRecordStatus status) { this.status = status; }
    public Instant getClientConfirmedAt() { return clientConfirmedAt; }
    public void setClientConfirmedAt(Instant clientConfirmedAt) { this.clientConfirmedAt = clientConfirmedAt; }
    public Instant getProviderConfirmedAt() { return providerConfirmedAt; }
    public void setProviderConfirmedAt(Instant providerConfirmedAt) { this.providerConfirmedAt = providerConfirmedAt; }
    public Instant getCompletedAt() { return completedAt; }
    public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }
    public Instant getCreatedAt() { return createdAt; }
}
