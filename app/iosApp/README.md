# Help Aldeia — Expansão iOS (Kotlin Multiplatform + Compose Multiplatform)

Conforme definido em `Arquitetura e Stack Tecnológica — Help Aldeia.pdf`, o desenvolvimento mobile inicia focado em **Android** (`androidApp/`), enquanto toda a lógica de domínio, comunicação HTTP com a API Spring Boot e telas declarativas já nascem no módulo compartilhado **`shared/`** (`commonMain`).

## Como acoplar o app iOS no futuro

1. Em um macOS com Xcode instalado, crie o projeto SwiftUI em `app/iosApp/`.
2. Exporte um `ComposeUIViewController` em `shared/src/iosMain/kotlin/com/helpaldeia/app/MainViewController.kt` chamando `HelpAldeiaApp()`.
3. Importe o framework estático `HelpAldeiaShared` gerado pelo Gradle no `ContentView.swift`.
