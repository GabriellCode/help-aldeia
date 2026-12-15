package com.helpaldeia.api.domain.entity;

import com.helpaldeia.api.domain.enums.MediaType;
import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "portfolio_items")
public class PortfolioItem {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "provider_id", nullable = false)
    private Profile provider;

    @Column(name = "file_url", nullable = false)
    private String fileUrl;

    @Enumerated(EnumType.STRING)
    @Column(name = "media_type", nullable = false, length = 20)
    private MediaType mediaType = MediaType.IMAGE;

    @Column(length = 255)
    private String caption;

    @Column(name = "is_before_after", nullable = false)
    private boolean beforeAfter = false;

    @Column(name = "authorized_by_client", nullable = false)
    private boolean authorizedByClient = true;

    @Column(name = "display_order", nullable = false)
    private int displayOrder = 0;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public UUID getId() { return id; }
    public Profile getProvider() { return provider; }
    public void setProvider(Profile provider) { this.provider = provider; }
    public String getFileUrl() { return fileUrl; }
    public void setFileUrl(String fileUrl) { this.fileUrl = fileUrl; }
    public MediaType getMediaType() { return mediaType; }
    public void setMediaType(MediaType mediaType) { this.mediaType = mediaType; }
    public String getCaption() { return caption; }
    public void setCaption(String caption) { this.caption = caption; }
    public boolean isBeforeAfter() { return beforeAfter; }
    public void setBeforeAfter(boolean beforeAfter) { this.beforeAfter = beforeAfter; }
    public boolean isAuthorizedByClient() { return authorizedByClient; }
    public void setAuthorizedByClient(boolean authorizedByClient) { this.authorizedByClient = authorizedByClient; }
    public int getDisplayOrder() { return displayOrder; }
    public void setDisplayOrder(int displayOrder) { this.displayOrder = displayOrder; }
    public Instant getCreatedAt() { return createdAt; }
}
