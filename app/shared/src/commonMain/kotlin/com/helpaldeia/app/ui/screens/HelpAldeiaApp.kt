package com.helpaldeia.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.helpaldeia.app.domain.model.ProviderSummary
import com.helpaldeia.app.ui.navigation.AppTab
import com.helpaldeia.app.ui.theme.*

private val sampleProviders = listOf(
    ProviderSummary("marcos-lima", "Marcos Lima", "Pintor", "Camaragibe, PE", "Aldeia dos Camarás", 4.9, 32, "R$ 25/m²", "Pinta paredes internas, fachadas e aplica textura."),
    ProviderSummary("joana-ribeiro", "Joana Ribeiro", "Manicure", "Camaragibe, PE", "Aldeia dos Camarás", 5.0, 41, "R$ 45", "Manicure e pedicure em domicílio, com material esterilizado."),
    ProviderSummary("edvaldo-souza", "Edvaldo Souza", "Jardineiro", "Camaragibe, PE", "Aldeia dos Camarás", 4.7, 19, "R$ 120", "Cuidado de jardins, hortas e poda. Orçamento no local."),
    ProviderSummary("carlos-almeida", "Carlos Almeida", "Eletricista", "Camaragibe, PE", "Aldeia dos Camarás", 4.8, 27, "R$ 90", "Instalações, troca de disjuntores e revisão elétrica.")
)

@Composable
fun HelpAldeiaApp() {
    HelpAldeiaTheme {
        var activeTab by remember { mutableStateOf(AppTab.HOME) }

        Scaffold(
            containerColor = Cream100,
            topBar = {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(Forest950)
                        .padding(horizontal = 20.dp, vertical = 18.dp)
                ) {
                    Column {
                        Text("Help ALDEIA", color = Cream100, fontWeight = FontWeight.ExtraBold, fontSize = 20.sp)
                        Text(
                            "Conectando quem precisa a quem faz • Camaragibe, PE",
                            color = Gold500,
                            fontSize = 12.sp
                        )
                    }
                }
            },
            bottomBar = {
                NavigationBar(containerColor = Color.White) {
                    AppTab.entries.forEach { tab ->
                        NavigationBarItem(
                            selected = activeTab == tab,
                            onClick = { activeTab = tab },
                            icon = { Text(tab.label.take(1), fontWeight = FontWeight.Bold) },
                            label = { Text(tab.label, fontSize = 11.sp) }
                        )
                    }
                }
            }
        ) { innerPadding ->
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding)
                    .padding(horizontal = 16.dp, vertical = 14.dp)
            ) {
                when (activeTab) {
                    AppTab.HOME -> HomeSection()
                    AppTab.SEARCH -> PlaceholderSection(
                        title = "Buscar profissionais",
                        subtitle = "Filtros por cidade, nota mínima (4+, 3+, todas), faixa de preço médio e raio PostGIS até 20 km."
                    )
                    AppTab.FAVORITES -> PlaceholderSection(
                        title = "Favoritos",
                        subtitle = "Lista privada de profissionais salvos para encontrar novamente com facilidade."
                    )
                    AppTab.MESSAGES -> PlaceholderSection(
                        title = "Mensagens",
                        subtitle = "Chat direto com histórico em tempo real. Telefone e endereço nunca são compartilhados automaticamente."
                    )
                    AppTab.PROVIDER -> PlaceholderSection(
                        title = "Painel do Prestador",
                        subtitle = "Métricas (visualizações, cliques em contato, avaliações), catálogo de serviços e portfólio via câmera/galeria."
                    )
                }
            }
        }
    }
}

@Composable
private fun HomeSection() {
    Text("Perto de você, em Camaragibe", fontWeight = FontWeight.ExtraBold, fontSize = 18.sp, color = Forest950)
    Spacer(Modifier.height(12.dp))
    LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        items(sampleProviders) { provider ->
            Card(
                colors = CardDefaults.cardColors(containerColor = Color.White),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Column {
                            Text(provider.displayName, fontWeight = FontWeight.Bold, fontSize = 16.sp, color = Forest950)
                            Text("${provider.primaryCategory} • ${provider.city}", fontSize = 13.sp, color = TextSecondary)
                        }
                        Text(provider.priceLabel, fontWeight = FontWeight.ExtraBold, color = Forest800)
                    }
                    Spacer(Modifier.height(6.dp))
                    Text("★ ${provider.averageRating} (${provider.reviewCount} avaliações)", fontSize = 13.sp, color = Gold500, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(4.dp))
                    Text(provider.shortDescription, fontSize = 13.sp, color = TextSecondary)
                }
            }
        }
    }
}

@Composable
private fun PlaceholderSection(title: String, subtitle: String) {
    Card(
        colors = CardDefaults.cardColors(containerColor = Color.White),
        shape = RoundedCornerShape(16.dp),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(modifier = Modifier.padding(20.dp)) {
            Text(title, fontWeight = FontWeight.ExtraBold, fontSize = 20.sp, color = Forest950)
            Spacer(Modifier.height(8.dp))
            Text(subtitle, fontSize = 14.sp, color = TextSecondary)
        }
    }
}
