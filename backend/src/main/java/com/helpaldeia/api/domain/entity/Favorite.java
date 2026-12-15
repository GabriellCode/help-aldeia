package com.helpaldeia.api.domain.entity;

import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "favorites", uniqueConstraints = {
        @UniqueConstraint(name = "uq_favorites_client_provider", columnNames = {"client_id", "provider_id"})
})
public class Favorite {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "client_id", nullable = false)
    private User client;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "provider_id", nullable = false)
    private Profile provider;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public UUID getId() { return id; }
    public User getClient() { return client; }
    public void setClient(User client) { this.client = client; }
    public Profile getProvider() { return provider; }
    public void setProvider(Profile provider) { this.provider = provider; }
    public Instant getCreatedAt() { return createdAt; }
}
