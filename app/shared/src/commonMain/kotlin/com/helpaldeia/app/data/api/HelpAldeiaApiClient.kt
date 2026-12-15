package com.helpaldeia.app.data.api

import com.helpaldeia.app.domain.model.Category
import com.helpaldeia.app.domain.model.ProviderSummary
import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.request.get
import io.ktor.client.request.parameter
import io.ktor.serialization.kotlinx.json.json
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

@Serializable
data class ApiEnvelope<T>(
    val success: Boolean,
    val message: String? = null,
    val data: T
)

/**
 * Cliente HTTP compartilhado via KMP para comunicação com a API Spring Boot.
 * No emulador Android, localhost do host corresponde a http://10.0.2.2:8080/api/v1.
 */
class HelpAldeiaApiClient(
    private val baseUrl: String = "http://10.0.2.2:8080/api/v1"
) {
    private val httpClient = HttpClient {
        install(ContentNegotiation) {
            json(Json { ignoreUnknownKeys = true })
        }
    }

    suspend fun fetchCategories(): List<Category> {
        val response: ApiEnvelope<List<Category>> = httpClient.get("$baseUrl/categories").body()
        return response.data
    }

    suspend fun searchProviders(
        city: String = "Camaragibe",
        category: String? = null,
        minRating: Double? = null,
        radiusKm: Double = 20.0
    ): List<ProviderSummary> {
        val response: ApiEnvelope<List<ProviderSummary>> = httpClient.get("$baseUrl/providers") {
            parameter("city", city)
            category?.let { parameter("category", it) }
            minRating?.let { parameter("minRating", it) }
            parameter("radiusKm", radiusKm)
        }.body()
        return response.data
    }
}
