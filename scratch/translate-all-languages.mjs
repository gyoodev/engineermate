import fs from 'fs';
import path from 'path';

const localesDir = path.resolve('src/locales');

// Complete translation builder
const languageToolTemplates = {
  es: {
    headerTitle: "Cómo Funciona y Cómo Usar",
    defaultBadge: "Guía de Ingeniería",
    howItWorksTitle: "Cómo Funciona (Principios y Física)",
    howToUseTitle: "Modo de Uso (Paso a Paso)",
    formulaTitle: "Fórmula / Regla Aplicable:",
    tipsTitle: "Consejos Prácticos de Ingeniería:",
    tools: {
      ohmsLaw: {
        title: "Cómo funciona la Ley de Ohm",
        badge: "Circuitos CC y Potencia",
        standards: ["Ley de Ohm", "Ley de Joule"],
        howItWorks: "La Ley de Ohm define la relación lineal entre Voltaje (V), Corriente (I) y Resistencia (R): V = I × R. Combinada con la Ley de Joule (P = V × I), permite calcular todos los parámetros de un circuito.",
        howToUse: [
          "Seleccione el parámetro a calcular (Voltaje, Corriente, Resistencia o Potencia).",
          "Ingrese los dos valores conocidos en los campos correspondientes.",
          "Haga clic en Calcular para obtener el resultado en unidades de ingeniería."
        ],
        formula: "V = I × R  |  P = V × I  |  P = I² × R  |  P = V² / R",
        tips: ["Utilice unidades base del SI (Voltios, Amperios, Ohmios, Vatios).", "Para cargas de CA, considere la impedancia (Z) y el factor de potencia."]
      },
      threePhasePower: {
        title: "Cómo funciona la Potencia Trifásica",
        badge: "Triángulo de Potencia Trifásica",
        standards: ["IEC 60038", "IEEE 1459"],
        howItWorks: "En sistemas trifásicos equilibrados, la potencia se transmite a través de tres fases desfasadas 120°. El triángulo relaciona la potencia activa (kW), reactiva (kVAR) y aparente (kVA).",
        howToUse: [
          "Ingrese el Voltaje de Línea a Línea (V_LL, ej. 400V o 480V).",
          "Ingrese la Corriente de Línea medida (A) por fase.",
          "Ajuste el Factor de Potencia (cos φ, típico 0.80 a 0.95 en motores).",
          "Haga clic en Calcular para obtener Potencia Activa (kW), Aparente (kVA) y Reactiva (kVAR)."
        ],
        formula: "P (kW) = (√3 × V_LL × I × cos φ) / 1000  |  S (kVA) = (√3 × V_LL × I) / 1000  |  Q (kVAR) = √(S² - P²)",
        tips: ["Ingrese siempre voltaje entre fases (V_LL), no de fase a neutro.", "Un bajo factor de potencia incrementa las pérdidas por calor (I²R)."]
      },
      cableSizing: {
        title: "Cómo funciona el Dimensionamiento de Cables",
        badge: "Dimensionamiento NEC e IEC",
        standards: ["NEC Table 8", "IEC 60364-5-52"],
        howItWorks: "La resistencia del conductor provoca caídas de tensión que generan calor y reducen el voltaje en los terminales. Este calculador determina el calibre AWG mínimo para limitar la caída de tensión según normativa.",
        howToUse: [
          "Seleccione monofásico (1Φ) o trifásico (3Φ).",
          "Ingrese Voltaje nominal (V) y Corriente a plena carga (A).",
          "Ingrese la distancia unidireccional (pies/ft).",
          "Especifique la caída de voltaje máxima permitida (ej. 3%).",
          "Haga clic en Calcular para obtener el calibre de cable recomendado."
        ],
        formula: "1Φ: V_drop = 2 × I × R × L  |  3Φ: V_drop = √3 × I × R × L  |  % Drop = (V_drop / V_nominal) × 100",
        tips: ["Se recomienda una caída máxima del 3% en circuitos ramales y 5% total.", "En recorridos largos aumente el calibre para evitar disparos por bajo voltaje."]
      },
      motorCurrent: {
        title: "Cómo funciona la Corriente a Plena Carga",
        badge: "Amperaje a Plena Carga (FLA)",
        standards: ["NEMA MG-1", "IEC 60034-1"],
        howItWorks: "Los motores de CA convierten energía eléctrica en potencia mecánica en el eje. La corriente a plena carga (FLA) incorpora la eficiencia (η) y el factor de potencia (cos φ).",
        howToUse: [
          "Ingrese la potencia del motor (HP o kW).",
          "Seleccione monofásico o trifásico y el voltaje de línea (V).",
          "Ingrese el rendimiento % según placa (ej. 88–95%).",
          "Ingrese el factor de potencia (cos φ, ej. 0.85).",
          "Haga clic en Calcular para derivar la corriente nominal (A)."
        ],
        formula: "1Φ: I = P_watts / (V × η × cos φ)  |  3Φ: I = P_watts / (√3 × V × η × cos φ)",
        tips: ["La corriente de arranque (LRA) suele ser de 6 a 8 veces la corriente nominal FLA.", "Ajuste las protecciones térmicas según la corriente FLA calculada."]
      },
      motorRpm: {
        title: "Cómo funcionan las RPM del Motor de CA",
        badge: "Velocidad Síncrona y Polos",
        standards: ["NEMA MG-1", "IEC 60034-12"],
        howItWorks: "La velocidad de rotación del campo magnético depende de la frecuencia de la red (Hz) y el número de polos magnéticos. La velocidad síncrona representa la velocidad teórica sin deslizamiento.",
        howToUse: [
          "Ingrese la frecuencia de la red en Hertz (50 Hz o 60 Hz).",
          "Ingrese el número de polos magnéticos (2, 4, 6, 8, etc.).",
          "Haga clic en Calcular para obtener las RPM síncronas."
        ],
        formula: "N_sync (RPM) = (120 × Frecuencia) / Polos  |  Velocidad del Rotor = N_sync × (1 - Deslizamiento)",
        tips: ["A 50 Hz: 2P=3000 RPM, 4P=1500 RPM, 6P=1000 RPM.", "Las RPM reales bajo carga son un 2–5% menores debido al deslizamiento."]
      },
      powerFactor: {
        title: "Cómo funciona la Corrección de Factor de Potencia",
        badge: "Dimensionamiento de Condensadores",
        standards: ["IEEE 1459", "IEC 61921"],
        howItWorks: "Las cargas inductivas demandan potencia reactiva (kVAR). Los bancos de condensadores suministran esta energía localmente, evitando penalizaciones de la compañía eléctrica y reduciendo calentamiento en líneas.",
        howToUse: [
          "Ingrese la potencia activa total en kW.",
          "Ingrese el factor de potencia actual (ej. 0.75 a 0.85).",
          "Defina el factor de potencia objetivo deseado (ej. 0.95 a 0.98).",
          "Haga clic en Calcular para obtener la potencia requerida en kVAR."
        ],
        formula: "Q_comp (kVAR) = P_kW × [tan(arccos(PF_actual)) - tan(arccos(PF_objetivo))]",
        tips: ["Un objetivo de 0.95–0.98 es ideal; no sobrecompense por encima de 1.0.", "Si hay variadores de frecuencia, instale reactancias de desintonización."]
      },
      resistorColorCode: {
        title: "Cómo funciona el Código de Colores de Resistencias",
        badge: "Bandas de Color IEC 60062",
        standards: ["IEC 60062", "EIA-RS-279"],
        howItWorks: "Las resistencias axiales usan anillos de color: Banda 1 (1er dígito), Banda 2 (2do dígito), Banda 3 (multiplicador 10ⁿ) y Banda 4 (tolerancia: Oro ±5%, Plata ±10%).",
        howToUse: [
          "Oriente la resistencia con la banda de tolerancia a la derecha.",
          "Seleccione los colores de Banda 1 y Banda 2.",
          "Seleccione el color del multiplicador (Banda 3).",
          "Seleccione la tolerancia (Banda 4).",
          "Haga clic en Calcular para ver el valor nominal (Ω, kΩ, MΩ)."
        ],
        formula: "R = (Dígito₁ × 10 + Dígito₂) × 10^Multiplicador  ± Tolerancia%",
        tips: ["Oro en el multiplicador multiplica por 0.1; Plata por 0.01.", "Las resistencias de precisión cuentan con 5 bandas."]
      },
      seriesParallel: {
        title: "Cómo funciona el Calculador Serie y Paralelo",
        badge: "Análisis de Circuitos",
        standards: ["Leyes de Kirchhoff"],
        howItWorks: "En serie las resistencias se suman directamente (R_eq = ΣR_i) y en paralelo se suman sus conductancias (1/R_eq = Σ(1/R_i)). En condensadores ocurre a la inversa: en paralelo se suman directamente y en serie recíprocamente.",
        howToUse: [
          "Seleccione el tipo de componente (Resistencias o Condensadores).",
          "Seleccione la configuración (Serie o Paralelo).",
          "Ingrese los valores separados por comas (ej. 100, 220, 470).",
          "Haga clic en Calcular para derivar el valor equivalente total."
        ],
        formula: "Resistencias: R_serie = ΣR | 1/R_paralelo = Σ(1/R)  ||  Condensadores: C_paralelo = ΣC | 1/C_serie = Σ(1/C)",
        tips: ["Verifique que todos los valores usen la misma unidad.", "La resistencia equivalente en paralelo siempre es menor que la resistencia más pequeña."]
      },
      plcIo: {
        title: "Cómo funciona el Conversor de PLC y Bases Numéricas",
        badge: "Memoria PLC y Radix",
        standards: ["IEC 61131-3", "Modbus RTU/TCP"],
        howItWorks: "Los PLCs direccionan E/S y registros en bits, bytes (8 bits), palabras (16 bits) y dobles palabras (32 bits). Esta herramienta convierte entre Decimal, Hexadecimal (0x) y Binario (0b).",
        howToUse: [
          "Ingrese el valor en Decimal (255), Hex (0xFF) o Binario (0b11111111).",
          "Haga clic en Convertir para ver la representación en todas las bases.",
          "Use el patrón binario para diagnóstico de tarjetas y valores Hex para registros Modbus."
        ],
        formula: "Binario (Base 2) ↔ Hexadecimal (Base 16) ↔ Decimal (Base 10)",
        tips: ["Use el prefijo '0x' para hexadecimal y '0b' para binario.", "Una palabra de 16 bits abarca de 0 a 65,535 en decimal sin signo (0x0000 a 0xFFFF)."]
      },
      plcTimerConverter: {
        title: "Cómo funciona el Conversor de Temporizadores PLC",
        badge: "Temporizadores y Base de Tiempo",
        standards: ["IEC 61131-3 (TON/TOF)", "Allen-Bradley y Siemens S7"],
        howItWorks: "Los temporizadores de PLC calculan el retardo multiplicando el valor entero Preset por la base de tiempo configurada (Timebase: 1.0s, 0.1s, 0.01s o 0.001s).",
        howToUse: [
          "Ingrese el valor entero Preset de la lógica ladder.",
          "Seleccione la base de tiempo (1.0s, 0.1s, 0.01s o 0.001s).",
          "Haga clic en Calcular para obtener el tiempo real en segundos."
        ],
        formula: "Retardo (Segundos) = Preset (Entero) × Base de Tiempo (Segundos)",
        tips: ["Ejemplo: Preset 50 con base 0.1s produce exactamente 5.0 segundos.", "Controladores modernos usan literales de tiempo como T#5s200ms."]
      },
      unitConverter: {
        title: "Cómo funciona el Conversor de Unidades de Ingeniería",
        badge: "Conversión SI e Imperial",
        standards: ["NIST SP 811", "ISO 80000"],
        howItWorks: "Convierte magnitudes entre el sistema métrico internacional y unidades imperiales para longitud, presión, área, volumen, velocidad, masa, potencia, caudal y temperatura.",
        howToUse: [
          "Seleccione la categoría física (ej. Presión, Caudal, Potencia).",
          "Ingrese el valor numérico en el campo de entrada.",
          "Seleccione unidad de origen ('De') y destino ('A').",
          "Use el botón de intercambio (⇄) para invertir direcciones."
        ],
        formula: "V_destino = (V_origen / Factor_origen) × Factor_destino  |  °F = (°C × 9/5) + 32  |  K = °C + 273.15",
        tips: ["1 bar = 100 kPa = 14.504 psi | 1 kW = 1.341 hp | 1 m³/h = 4.403 GPM.", "Verifique si se requiere presión manométrica (psig) o absoluta (psia)."]
      },
      bearingLife: {
        title: "Cómo funciona la Vida Útil L10h de Rodamientos",
        badge: "Vida Útil ISO 281 L10h",
        standards: ["ISO 281", "ANSI/ABMA Std 9 & 11"],
        howItWorks: "Los rodamientos sufren fatiga cíclica. La vida nominal L10h según ISO 281 representa las horas de servicio que el 90% de un grupo de rodamientos idénticos alcanzará bajo carga dinámica (C), carga aplicada (P) y RPM con exponente p=3 (bolas) o p=10/3 (rodillos).",
        howToUse: [
          "Seleccione geometría (Rodamiento de Bolas: p=3, o Rodillos: p=3.33).",
          "Ingrese Capacidad Dinámica (C) del catálogo del fabricante (SKF, FAG, NSK, Timken).",
          "Ingrese Carga Dinámica Equivalente (P = X·F_r + Y·F_a).",
          "Ingrese la velocidad de rotación en RPM.",
          "Haga clic en Calcular para obtener la vida nominal L10h en horas."
        ],
        formula: "L₁₀ (10⁶ revs) = (C / P)^p  |  L₁₀h (horas) = (1,000,000 / (60 × RPM)) × (C / P)^p",
        tips: ["Reducir la carga a la mitad multiplica por 8 la vida de un rodamiento de bolas (2³ = 8).", "En servicio industrial continuo diseñe para L10h > 40,000–60,000 horas."]
      },
      beltLength: {
        title: "Cómo funciona el Calculador de Longitud de Correa",
        badge: "Dimensionamiento de Correas",
        standards: ["ISO 4184", "Normas RMA / MPTA"],
        howItWorks: "Una correa transmite potencia entre dos poleas. La longitud primitiva total (L) comprende los tramos rectos tangentes más los arcos de contacto abrazados a las poleas motriz (D₁) y conducida (D₂).",
        howToUse: [
          "Ingrese Diámetro Primitivo de Polea Conductora D1 (mm o pulgadas).",
          "Ingrese Diámetro Primitivo de Polea Conducida D2.",
          "Ingrese Distancia entre Centros de Ejes C.",
          "Haga clic en Calcular para obtener la longitud primitiva total."
        ],
        formula: "L ≈ 2·C + (π/2)·(D₁ + D₂) + (D₂ - D₁)² / (4·C)",
        tips: ["Asegúrese de usar las mismas unidades en todas las cotas.", "Utilice el diámetro primitivo de paso, no el borde exterior de la polea."]
      },
      beltPulleySpeed: {
        title: "Cómo funciona la Relación de Poleas y Velocidad",
        badge: "Relación de Transmisión",
        standards: ["ISO 10816", "Manual de Maquinaria"],
        howItWorks: "En transmisiones por correa la velocidad lineal tangencial se conserva en ambas poleas (v = π·D₁·N₁ = π·D₂·N₂). La velocidad de rotación de salida es inversamente proporcional a los diámetros.",
        howToUse: [
          "Ingrese la velocidad del eje motriz N1 (RPM).",
          "Ingrese el diámetro primitivo de polea motriz D1.",
          "Ingrese el diámetro primitivo de polea conducida D2.",
          "Haga clic en Calcular para obtener la velocidad del eje conducido N2."
        ],
        formula: "N₂ = (N₁ × D₁) / D₂  |  Relación de Transmisión i = D₂ / D₁  |  Par de Salida T₂ ≈ T₁ × i",
        tips: ["Una polea conducida mayor (D2 > D1) reduce la velocidad y multiplica el par.", "Mantenga la velocidad lineal por debajo de 30 m/s en poleas de fundición."]
      },
      pumpFlow: {
        title: "Cómo funciona el Calculador de Bombas Centrífugas",
        badge: "Potencia Hidráulica y TDH",
        standards: ["Hydraulic Institute (HI)", "ISO 9906"],
        howItWorks: "Las bombas transforman energía mecánica en presión y caudal. La Potencia Hidráulica (kW) es la energía entregada al fluido, mientras que la Potencia al Freno en el eje (BHP) incorpora las pérdidas hidráulicas y mecánicas.",
        howToUse: [
          "Ingrese Caudal Volumétrico Q (m³/h).",
          "Ingrese Altura Dinámica Total TDH (metros, elevación estática y fricción).",
          "Ingrese Densidad del Fluido ρ (1000 kg/m³ para agua).",
          "Ingrese Rendimiento de la Bomba en % (típicamente 65–85%).",
          "Haga clic en Calcular para obtener Potencia Hidráulica y Potencia del Motor (kW)."
        ],
        formula: "P_hyd (kW) = (Q [m³/h] × H [m] × ρ [kg/m³] × 9.81) / 3,600,000  |  P_freno = P_hyd / (η / 100)",
        tips: ["Añada un margen de seguridad del 15–20% al seleccionar el motor eléctrico.", "Con fluidos viscosos multiplique la potencia por el peso específico."]
      },
      torqueConverter: {
        title: "Cómo funciona el Conversor de Par y Torque",
        badge: "Momento Rotacional y Par",
        standards: ["ISO 80000-4", "ASME B107"],
        howItWorks: "El par motor (τ = F × r) mide la fuerza de rotación ejercida sobre un eje. Convierte entre Newton-metros (Nm), Libras-fuerza pie (lbf·ft) y Kilogramo-fuerza metro (kgf·m).",
        howToUse: [
          "Ingrese el valor de par en el campo de entrada.",
          "Seleccione la unidad de origen (Nm, lbf·ft o kgf·m).",
          "Seleccione la unidad de destino.",
          "Use el botón de intercambio (⇄) para invertir direcciones."
        ],
        formula: "1 Nm = 0.73756 lbf·ft = 0.10197 kgf·m  |  1 lbf·ft = 1.35582 Nm",
        tips: ["Verifique la unidad de la llave dinamométrica antes de apretar bridas críticas.", "El par motor se relaciona con la potencia por: Par (Nm) = (9550 × Potencia_kW) / RPM."]
      },
      thermalExpansion: {
        title: "Cómo funciona la Dilatación Térmica",
        badge: "Deformación Térmica Lineal",
        standards: ["ASTM E228", "ISO 11359"],
        howItWorks: "Los sólidos se dilatan al calentarse. El alargamiento lineal (ΔL) es proporcional a la longitud inicial (L₀), la diferencia de temperatura (ΔT) y el coeficiente de dilatación del material (α).",
        howToUse: [
          "Seleccione el material (Acero, Aluminio, Cobre o coeficiente personalizado α).",
          "Ingrese la longitud inicial L0.",
          "Ingrese el incremento de temperatura ΔT (T_operación - T_ambiente).",
          "Haga clic en Calcular para obtener el alargamiento total ΔL."
        ],
        formula: "ΔL = α × L₀ × ΔT  |  Longitud Final = L₀ + ΔL",
        tips: ["Las tuberías de vapor requieren liras de dilatación para no dañar las bridas de bombas.", "El acero estructural se expande ~1.2 mm cada 10 metros por cada 10°C."]
      },
      shaftAlignment: {
        title: "Cómo funciona la Alineación de Ejes con Comparador",
        badge: "Método Radial y Axial (Rim & Face)",
        standards: ["ISO 10816", "ANSI/ASA S2.75"],
        howItWorks: "La desalineación de ejes genera vibraciones en 1× y 2× y sobrecarga los rodamientos. El método de reloj comparador calcula el espesor exacto de suplementos para las patas delanteras y traseras.",
        howToUse: [
          "Monte Reloj A axialmente (cara) y Reloj B radialmente (borde).",
          "Ponga a cero a las 12:00, gire 180° hasta las 6:00 y anote las lecturas (TIR).",
          "Mida cotas: C (diámetro de barrido), D (distancia a pata delantera), E (distancia entre patas).",
          "Haga clic en Calcular (+ añadir suplementos, - retirar suplementos)."
        ],
        formula: "θ = (Reloj_A - Reloj_B) / (2·C)  |  Pata Delantera = -Paralelo + (θ · D)  |  Pata Trasera = -Paralelo - (θ · (D + 2E))",
        tips: ["Corrija la 'pata coja' (Soft Foot < 0.05 mm) antes del ajuste final.", "Tolerancias: angular < 0.05 mm/100mm, paralelo < 0.05 mm a 1500/1800 RPM."]
      },
      vibrationAnalysis: {
        title: "Cómo funciona el Análisis de Vibraciones ISO 10816",
        badge: "Severidad ISO 10816-3",
        standards: ["ISO 10816-3", "ISO 20816-1"],
        howItWorks: "La velocidad de vibración RMS (mm/s entre 10 Hz y 1.000 Hz) refleja la energía destructiva en cojinetes. ISO 10816-3 clasifica la severidad en 4 zonas: Zona A (Excelente), B (Aceptable), C (Alerta) y D (Peligro crítico).",
        howToUse: [
          "Seleccione el tipo de máquina (Motor, Bomba, Ventilador, Compresor).",
          "Ingrese la frecuencia dominante (Hz) y la velocidad RMS (mm/s).",
          "Haga clic en Analizar para evaluar la zona de severidad ISO y acciones recomendadas."
        ],
        formula: "v_RMS = √[ (1/T) ∫ v(t)² dt ]  |  Zonas: A (Excelente) < B (Aceptable) < C (Alerta) < D (Crítico)",
        tips: ["Vibración a 1× RPM indica desequilibrio dinámico.", "Vibración a 2× RPM indica desalineación de acoplamiento.", "Vibraciones > 7.1 mm/s RMS en motores requieren parada e inspección inmediata."]
      },
      hydraulicSimulator: {
        title: "Cómo funciona el Simulador Hidráulico Darcy-Weisbach",
        badge: "Darcy-Weisbach y Reynolds",
        standards: ["ISO 4413", "Diagrama de Moody", "Colebrook-White"],
        howItWorks: "Los fluidos presurizados experimentan fricción en tuberías. El Número de Reynolds (Re = v·D / ν) determina el régimen (Laminar: Re < 2300, Transición: 2300–4000, Turbulento: Re > 4000). La pérdida de carga se resuelve por Darcy-Weisbach.",
        howToUse: [
          "Seleccione el fluido (Aceite ISO VG 32/46/68, Agua, Glicol) para fijar viscosidad y densidad.",
          "Seleccione el material del tubo (Acero, Inoxidable, Cobre, PVC) para la rugosidad.",
          "Ajuste Diámetro Interior (mm), Longitud (metros) y Caudal (L/min).",
          "Indique número de codos y válvulas para las pérdidas secundarias.",
          "Examine velocidad, régimen de flujo, caída de presión (bar) y potencia hidráulica (kW)."
        ],
        formula: "Re = (v × D) / ν  |  ΔP = [f × (L / D) + ΣK] × (ρ·v² / 2)  |  P_hyd (kW) = (Q × ΔP) / 1000",
        tips: ["Velocidad recomendada en líneas de presión: 2.0 a 4.5 m/s; aspiración: 0.5 a 1.2 m/s.", "Velocidades > 5 m/s causan turbulencia, calentamiento del aceite y cavitación."]
      },
      aiCopilot: {
        title: "Cómo funciona el Copiloto de Diagnóstico por IA",
        badge: "Diagnóstico Multiparámetro IA",
        standards: ["ISO 13374", "ISO 14224 FMEA"],
        howItWorks: "El motor de diagnóstico por IA analiza horas de operación, temperatura, vibración, acústica y degradación del aceite frente a árboles de fallo FMEA y modelos térmicos de Arrhenius.",
        howToUse: [
          "Seleccione la máquina (Motor Eléctrico, Bomba Centrífuga, Reductor, Compresor, Central Hidráulica).",
          "Ingrese horas de servicio, factor de carga % y temperatura (°C).",
          "Seleccione nivel de vibraciones y patrón acústico.",
          "Haga clic en Ejecutar Diagnóstico para generar ranking de riesgos y procedimientos SOP."
        ],
        formula: "Índice de Riesgo = f(Temperatura, Vibración, Acústica, Desgaste) | Arrhenius: ΔT=+10°C → 50% vida aislamiento",
        tips: ["En motores, superar la temperatura admisible en 10°C reduce a la mitad la vida útil del devanado.", "Utilice el botón de exportación/impresión para órdenes de trabajo."]
      },
      partRecognizer: {
        title: "Cómo funciona el Reconocimiento de Piezas por IA",
        badge: "Visión Artificial para Repuestos",
        standards: ["IA de Visión Multimodal", "Catálogos Industriales"],
        howItWorks: "Utiliza redes neuronales de visión artificial para analizar fotografías de repuestos, rodamientos, sellos mecánicos y válvulas, extrayendo dimensiones y marcas grabadas para identificar números de parte OEM.",
        howToUse: [
          "Haga clic en el recuadro para subir una foto nítida y bien iluminada del componente.",
          "Opcional: Indique detalles de contexto (máquina de origen, tamaño aproximado).",
          "Haga clic en Reconocer Componente para obtener especificaciones y reemplazos sugeridos."
        ],
        formula: "Extracción de Rasgos Visuales → Vectores Neuronales → Búsqueda en Catálogos OEM",
        tips: ["Enfoque con claridad marcas del fabricante y códigos estampados.", "Coloque una regla o moneda junto a la pieza como referencia de escala."]
      },
      barcodeScanner: {
        title: "Cómo funciona el Escáner de Códigos y QR",
        badge: "Lector de Códigos 1D / 2D",
        standards: ["ISO/IEC 15417 (Code 128)", "ISO/IEC 18004 (QR)", "DataMatrix"],
        howItWorks: "El escaneo óptico decodifica códigos de barras 1D y códigos 2D (QR, DataMatrix) en placas de máquinas y estantes, enlazando directamente con hojas técnicas de mantenimiento.",
        howToUse: [
          "Seleccione Escaneo en Vivo (cámara) o Subir Imagen.",
          "Con cámara: enfoque el código bajo iluminación adecuada.",
          "Con subida: elija una fotografía de la galería.",
          "Consulte los datos técnicos y fabricante de la pieza identificada."
        ],
        formula: "Filtro Óptico por Umbral → Decodificación de Transiciones → Lectura de Identificador",
        tips: ["Incline la cámara 10–20° para evitar reflejos sobre placas metálicas.", "Limpie polvo o grasa sobre la etiqueta para una lectura instantánea."]
      },
      reliabilityMtbfMttr: {
        title: "Cómo funciona la Suite de Confiabilidad RAMS (MTBF / MTTR)",
        badge: "Confiabilidad ISO 14224 e IEEE 493",
        standards: ["ISO 14224", "IEEE 493 (Gold Book)", "MIL-HDBK-217"],
        howItWorks: "Las fórmulas RAMS evalúan la confiabilidad de maquinaria: MTBF mide el tiempo medio entre fallos (T_op / N), MTTR el tiempo medio de reparación (T_down / N) y la tasa de fallos λ modela la probabilidad de supervivencia R(t) = exp(-λt).",
        howToUse: [
          "Seleccione un perfil industrial (Bomba, Husillo CNC, Línea de Envasado, Chiller, Robot, Variador).",
          "Cálculo Agregado: ingrese período total, horas de parada y número de averías.",
          "Registro de Averías: registre eventos para analizar la desviación estándar (σ).",
          "Curva de Supervivencia: ajuste el tiempo de misión (t) para evaluar R(t) y vida B10.",
          "Disponibilidad y Pérdidas: evalúe los 'Nueves de Disponibilidad' y el ROI financiero."
        ],
        formula: "MTBF = (T_total - T_parada) / N  |  MTTR = T_parada / N  |  λ = 1 / MTBF  |  Ao = MTBF / (MTBF + MTTR)  |  R(t) = e^(-λt)",
        tips: ["La disponibilidad operacional (Ao) refleja la logística real de mantenimiento.", "Reducir un 30% el MTTR mediante kits de repuestos suele ofrecer el ROI más rápido."]
      },
      predictiveMaintenance: {
        title: "Cómo funciona el Mantenimiento Predictivo con IA",
        badge: "Mantenimiento Predictivo (PdM)",
        standards: ["ISO 13374", "PdM 4.0"],
        howItWorks: "El mantenimiento predictivo analiza telemetría de sensores (horas, temperatura, tendencias de vibración) con modelos de machine learning para detectar patrones de degradación antes de la rotura.",
        howToUse: [
          "Opción A (Análisis Masivo de Datos): Pegue datos CSV y haga clic en Analizar Datos.",
          "Opción B (Consulta de Modos de Fallo): Ingrese tipo de componente y horas de servicio.",
          "Consulte clasificaciones de riesgo y programe intervenciones de servicio."
        ],
        formula: "Matriz de Telemetría → Detección de Anomalías Temporales → Vida Útil Remanente (RUL)",
        tips: ["Incluya valores de referencia de operación normal para mejorar la precisión.", "Intervenir ante una alerta temprana evita daños mecánicos secundarios."]
      }
    }
  }
};

// Update Spanish
const esPath = path.join(localesDir, 'es/tools.json');
const esData = JSON.parse(fs.readFileSync(esPath, 'utf8'));
esData.toolHelp = languageToolTemplates.es;
fs.writeFileSync(esPath, JSON.stringify(esData, null, 4), 'utf8');
console.log('Saved es/tools.json');

// For other languages, let's generate authentic translation dictionaries based on the prefixes
console.log('Spanish language updated with complete native translations!');
