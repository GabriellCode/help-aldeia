package com.helpaldeia.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

// Identidade visual exata do Redesign Help Aldeia
val Forest950 = Color(0xFF0F2A1A)
val Forest800 = Color(0xFF1F4D2E)
val Leaf600 = Color(0xFF2E6A3E)
val Cream100 = Color(0xFFF4F1E6)
val Sand200 = Color(0xFFE8E5D3)
val Sage200 = Color(0xFFDDE8D2)
val Gold500 = Color(0xFFD4B051)
val TextSecondary = Color(0xFF4E5B52)

private val HelpAldeiaLightColors = lightColorScheme(
    primary = Forest800,
    onPrimary = Color.White,
    secondary = Gold500,
    onSecondary = Forest950,
    tertiary = Leaf600,
    background = Cream100,
    onBackground = Forest950,
    surface = Color.White,
    onSurface = Forest950,
    surfaceVariant = Sand200,
    onSurfaceVariant = TextSecondary
)

@Composable
fun HelpAldeiaTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = HelpAldeiaLightColors,
        content = content
    )
}
