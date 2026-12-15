package com.helpaldeia.app.domain.model

import kotlinx.serialization.Serializable

@Serializable
enum class UserRole {
    CLIENT,
    PROVIDER,
    ADMIN
}

@Serializable
data class Category(
    val id: String,
    val name: String,
    val slug: String,
    val subtitle: String
)

@Serializable
data class ProviderSummary(
    val profileId: String,
    val displayName: String,
    val primaryCategory: String,
    val city: String,
    val region: String,
    val averageRating: Double,
    val reviewCount: Int,
    val priceLabel: String,
    val shortDescription: String
)

@Serializable
data class ConversationSummary(
    val conversationId: String,
    val participantName: String,
    val lastMessage: String,
    val timestampLabel: String
)
