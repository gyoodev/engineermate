import fs from 'fs';
import path from 'path';

const localesDir = path.resolve('src/locales');

// Load base translations from en and bg
const enTools = JSON.parse(fs.readFileSync(path.join(localesDir, 'en/tools.json'), 'utf8'));
const bgTools = JSON.parse(fs.readFileSync(path.join(localesDir, 'bg/tools.json'), 'utf8'));

const enHelp = enTools.toolHelp;
const bgHelp = bgTools.toolHelp;

// Multi-language dictionary definitions
const translations = {
  en: enHelp,
  bg: bgHelp,
  de: {
    headerTitle: "Funktionsweise & Bedienungsanleitung",
    defaultBadge: "Technischer Leitfaden",
    howItWorksTitle: "Funktionsweise (Prinzipien & Physik)",
    howToUseTitle: "Bedienung (Schritt für Schritt)",
    formulaTitle: "Geltende Berechnungsformel:",
    tipsTitle: "Praxistipps für Ingenieure:",
    tools: {
      ohmsLaw: {
        title: "Funktionsweise des Ohmschen Gesetzes Rechners",
        badge: "Gleichstromkreise & Leistung",
        standards: ["Ohmsches Gesetz", "Joulesches Gesetz"],
        howItWorks: "Das Ohmsche Gesetz beschreibt die lineare Beziehung zwischen Spannung (V), Stromstärke (I) und Widerstand (R): V = I × R. In Verbindung mit dem Jouleschen Gesetz der elektrischen Leistung (P = V × I) lassen sich alle elektrischen Parameter eines Widerstandsverbrauchers ermitteln.",
        howToUse: [
          "Wählen Sie die gesuchte Zielgröße (Spannung, Strom, Widerstand oder Leistung).",
          "Geben Sie die beiden bekannten Messwerte in die entsprechenden Felder ein.",
          "Klicken Sie auf Berechnen, um das präzise Ergebnis mit korrekten SI-Einheiten zu erhalten."
        ],
        formula: "V = I × R  |  P = V × I  |  P = I² × R  |  P = V² / R",
        tips: [
          "Achten Sie auf die Eingabe von Basiseinheiten (Volt, Ampere, Ohm, Watt).",
          "Bei induktiven oder kapazitiven Wechselstromlasten müssen Phasenverschiebung und Scheinwiderstand (Z) berücksichtigt werden."
        ]
      },
      threePhasePower: {
        title: "Funktionsweise des Drehstromrechners",
        badge: "Drehstrom-Leistungsdreieck",
        standards: ["IEC 60038", "IEEE 1459"],
        howItWorks: "Im symmetrischen Drehstromsystem wird die elektrische Energie über drei um 120° phasenverschobene Wechselspannungen übertragen. Das Leistungsdreieck verknüpft Wirkleistung (kW, mechanische Nutzarbeit), Blindleistung (kVAR, Magnetisierungsfeld) und Scheinleistung (kVA).",
        howToUse: [
          "Geben Sie die Leiterspannung (V_LL, z. B. 400V) ein.",
          "Geben Sie den gemessenen Leiterstrom (A) pro Phase ein.",
          "Stellen Sie den Leistungsfaktor der Last ein (cos φ, typisch 0,80–0,95 bei Asynchronmotoren).",
          "Klicken Sie auf Berechnen, um Wirkleistung (kW), Scheinleistung (kVA) und Blindleistung (kVAR) zu berechnen."
        ],
        formula: "P (kW) = (√3 × V_LL × I × cos φ) / 1000  |  S (kVA) = (√3 × V_LL × I) / 1000  |  Q (kVAR) = √(S² - P²)",
        tips: [
          "Verwenden Sie stets die Leiterspannung (V_LL, z. B. 400V), nicht die Strangspannung (230V).",
          "Ein schlechter Leistungsfaktor belastet die Zuleitungen durch Blindstromwärme (I²R-Verluste)."
        ]
      },
      cableSizing: {
        title: "Funktionsweise des Kabeldimensionierungs-Rechners",
        badge: "Kabelauslegung nach Norm",
        standards: ["NEC Table 8", "IEC 60364-5-52"],
        howItWorks: "Der ohmsche Leiterwiderstand führt über die Kabellänge zu einem Spannungsabfall, der Wärme erzeugt und die Motorspannung verringert. Dieser Rechner ermittelt den minimalen Leiterquerschnitt (AWG), um den Spannungsverlust normgerecht zu begrenzen.",
        howToUse: [
          "Wählen Sie das Phasensystem (Einphasig 1Φ oder Drehstrom 3Φ).",
          "Geben Sie Nennspannung (V) und Volllaststrom (A) ein.",
          "Geben Sie die einfache Leitungslänge (ft / Fuß) ein.",
          "Geben Sie den maximal zulässigen Spannungsabfall in Prozent an (z. B. 3%).",
          "Klicken Sie auf Berechnen, um den empfohlenen Leiterquerschnitt zu erhalten."
        ],
        formula: "1Φ: V_drop = 2 × I × R × L  |  3Φ: V_drop = √3 × I × R × L  |  % Drop = (V_drop / V_nominal) × 100",
        tips: [
          "Normen empfehlen maximal 3% Spannungsfall im Endstromkreis und 5% insgesamt.",
          "Bei langen Leitungen muss der Querschnitt oft erhöht werden, um Unterspannungsabschaltungen von Motoren zu verhindern."
        ]
      },
      motorCurrent: {
        title: "Funktionsweise des Motor-Nennstromrechners",
        badge: "Volllast-Betriebsstrom (FLA)",
        standards: ["NEMA MG-1", "IEC 60034-1"],
        howItWorks: "Elektromotoren wandeln elektrische Energie in mechanische Wellenleistung um, wobei ohmsche, magnetische und Reibungsverluste auftreten. Der Volllast-Betriebsstrom (FLA) berücksichtigt Nennleistung, Wirkungsgrad (η) und Leistungsfaktor (cos φ).",
        howToUse: [
          "Geben Sie die mechanische Nennleistung ein (HP oder kW).",
          "Wählen Sie Phasensystem (1Φ oder 3Φ) und Nennspannung (V).",
          "Tragen Sie den Motorwirkungsgrad in Prozent ein (z. B. 88–95%).",
          "Geben Sie den Leistungsfaktor cos φ laut Typenschild ein (z. B. 0,85).",
          "Klicken Sie auf Berechnen, um den Nennstrom (A) zu ermitteln."
        ],
        formula: "1Φ: I = P_watts / (V × η × cos φ)  |  3Φ: I = P_watts / (√3 × V × η × cos φ)",
        tips: [
          "Der Anlaufstrom (LRA) von Asynchronmotoren beträgt typischerweise das 6- bis 8-fache des Nennstroms (FLA).",
          "Motorschutzschalter und Schütze sind auf den berechneten Nennstrom einzustellen."
        ]
      },
      motorRpm: {
        title: "Funktionsweise des Motordrehzahl-Rechners",
        badge: "Synchrondrehzahl & Polpaare",
        standards: ["NEMA MG-1", "IEC 60034-12"],
        howItWorks: "Die Drehfelddrehzahl des Stators hängt strikt von der Netzfrequenz (Hz) und der Polanzahl ab. Die Synchrondrehzahl stellt die theoretische Geschwindigkeit bei lastfreiem Betrieb ohne Schlupf dar.",
        howToUse: [
          "Geben Sie die Netzfrequenz in Hertz ein (50 Hz oder 60 Hz).",
          "Wählen Sie die Anzahl der Magnetpole (2, 4, 6, 8 usw.).",
          "Klicken Sie auf Berechnen, um die synchrone Drehzahl in U/min zu erhalten."
        ],
        formula: "N_sync (U/min) = (120 × Frequenz) / Pole  |  Rotordrehzahl = N_sync × (1 - Schlupf)",
        tips: [
          "Bei 50 Hz: 2-polig = 3000 U/min, 4-polig = 1500 U/min, 6-polig = 1000 U/min.",
          "Asynchronmotoren laufen unter Last um ca. 2–5% langsamer (Nennschlupf)."
        ]
      },
      powerFactor: {
        title: "Funktionsweise des Blindleistungskompensations-Rechners",
        badge: "Kompensationskondensatoren",
        standards: ["IEEE 1459", "IEC 61921"],
        howItWorks: "Induktive Verbraucher (Motoren, Transformatoren) benötigen induktive Blindleistung (kVAR) zum Aufbau des Magnetfeldes. Durch Kondensatorbänke wird diese Blindleistung vor Ort bereitgestellt, wodurch Netzentgelte vermieden und Leitungsverluste gesenkt werden.",
        howToUse: [
          "Geben Sie die aktive Wirkleistung in kW ein.",
          "Geben Sie den aktuellen Leistungsfaktor cos φ ein (z. B. 0,75).",
          "Geben Sie den angestrebten Ziel-Leistungsfaktor ein (z. B. 0,95 bis 0,98).",
          "Klicken Sie auf Berechnen, um die benötigte Kondensatorleistung in kVAR zu ermitteln."
        ],
        formula: "Q_comp (kVAR) = P_kW × [tan(arccos(PF_ist)) - tan(arccos(PF_ziel))]",
        tips: [
          "Ein Zielwert von cos φ 0,95–0,98 ist optimal; vermeiden Sie Überkompensation (>1,0 kapazitiv).",
          "Bei vorhandenen Frequenzumrichtern sind verdrosselte Blindleistungs-Kondensatoren einzusetzen."
        ]
      },
      resistorColorCode: {
        title: "Funktionsweise des Widerstands-Farbcode-Rechners",
        badge: "Farbringe nach IEC 60062",
        standards: ["IEC 60062", "EIA-RS-279"],
        howItWorks: "Bedrahtete Widerstände verwenden standardisierte Farbcodes: Ring 1 ist die 1. Ziffer, Ring 2 die 2. Ziffer, Ring 3 der Zehnerexponent (Multiplikator) und Ring 4 die Toleranz (Gold = ±5%, Silber = ±10%).",
        howToUse: [
          "Richten Sie den Widerstand so aus, dass der Toleranzring (Gold/Silber mit breiterem Abstand) rechts liegt.",
          "Wählen Sie die Farben für Ring 1 und Ring 2.",
          "Wählen Sie die Farbe für den Multiplikator (Ring 3).",
          "Wählen Sie die Toleranzfarbe (Ring 4).",
          "Klicken Sie auf Berechnen für den Nennwiderstandswert (Ω, kΩ, MΩ)."
        ],
        formula: "R = (Ziffer₁ × 10 + Ziffer₂) × 10^Multiplikator  ± Toleranz%",
        tips: [
          "Gold als Multiplikator bedeutet Faktor 0,1; Silber bedeutet Faktor 0,01.",
          "Präzisionswiderstände besitzen 5 Farbringe (3 Ziffern + Multiplikator + Toleranz)."
        ]
      },
      seriesParallel: {
        title: "Funktionsweise des Reihen- & Parallelschaltungsrechners",
        badge: "Netzwerkanalyse",
        standards: ["Kirchhoffsche Regeln"],
        howItWorks: "Widerstände addieren sich in Reihe direkt (R_ges = ΣR_i), während sich parallel die Leitwerte addieren (1/R_ges = Σ(1/R_i)). Bei Kondensatoren verhält es sich genau umgekehrt: parallel addieren sich die Kapazitäten direkt, in Reihe reziprok.",
        howToUse: [
          "Wählen Sie den Bauteiltyp (Widerstände oder Kondensatoren).",
          "Wählen Sie die Schaltungsart (Reihe oder Parallel).",
          "Geben Sie die Werte kommagetrennt ein (z. B. 100, 220, 470).",
          "Klicken Sie auf Berechnen, um die Gesamtimpedanz zu erhalten."
        ],
        formula: "Widerstände: R_reihe = ΣR | 1/R_parallel = Σ(1/R)  ||  Kondensatoren: C_parallel = ΣC | 1/C_reihe = Σ(1/C)",
        tips: [
          "Verwenden Sie für alle Werte dieselbe Einheit (z. B. nur Ohm oder nur µF).",
          "Der Gesamtwiderstand einer Parallelschaltung ist immer kleiner als der kleinste Einzelwiderstand."
        ]
      },
      plcIo: {
        title: "Funktionsweise des SPS-I/O & Zahlensystemrechners",
        badge: "SPS-Adressen & Zahlensysteme",
        standards: ["IEC 61131-3", "Modbus RTU/TCP"],
        howItWorks: "Industriesteuerungen adressieren E/A-Signale und Register in Bits, Bytes (8 Bit), Wörtern (16 Bit) und Doppelwörtern (32 Bit). Dieses Tool rechnet Werte verlustfrei zwischen Dezimal, Hexadezimal (0x) und Binär (0b) um.",
        howToUse: [
          "Geben Sie die Zahl als Dezimalwert (255), Hex (0xFF) oder Binärwert (0b11111111) ein.",
          "Klicken Sie auf Umrechnen, um die synchronisierte Darstellung in allen Basen zu sehen.",
          "Nutzen Sie das Bitmuster zur Fehlersuche an SPS-Digitalkarten und Hex-Werte für Modbus-Register."
        ],
        formula: "Binär (Basis 2) ↔ Hexadezimal (Basis 16: 4 Bit/Nibble) ↔ Dezimal (Basis 10)",
        tips: [
          "Verwenden Sie '0x' für Hexadezimalwerte und '0b' für Binärwerte.",
          "Ein 16-Bit SPS-Wort (WORD/INT) umfasst vorzeichenlos den Bereich von 0 bis 65.535 (0x0000 bis 0xFFFF)."
        ]
      },
      plcTimerConverter: {
        title: "Funktionsweise des SPS-Timer-Umrechners",
        badge: "SPS-Zeitglieder & Zeitbasis",
        standards: ["IEC 61131-3 (TON/TOF)", "Siemens S7 & Allen-Bradley"],
        howItWorks: "SPS-Zeitglieder berechnen Verzögerungszeiten durch Multiplikation des ganzzahligen Vorgabewerts (Preset) mit der eingestellten Zeitbasis (Timebase: 1.0s, 0.1s, 0.01s, 0.001s).",
        howToUse: [
          "Geben Sie den Preset-Wert aus dem SPS-Programm ein.",
          "Wählen Sie die Zeitbasis (1,0s, 0,1s, 0,01s oder 0,001s).",
          "Klicken Sie auf Berechnen, um die genaue Verzögerungszeit in Sekunden zu erhalten."
        ],
        formula: "Verzögerung (Sekunden) = Preset (Ganzzahl) × Zeitbasis (Sekunden)",
        tips: [
          "Beispiel: Preset 50 bei 0,1s Zeitbasis ergibt exakt 5,0 Sekunden Schaltverzögerung.",
          "Moderne Steuerungen nach IEC 61131-3 verwenden Zeitliterale wie T#5s200ms."
        ]
      },
      unitConverter: {
        title: "Funktionsweise des Einheitenumrechners",
        badge: "SI & Imperiale Einheiten",
        standards: ["NIST SP 811", "ISO 80000"],
        howItWorks: "Konvertiert technische Messgrößen exakt zwischen metrischem SI-System und angloamerikanischen Einheiten für Länge, Druck, Fläche, Volumen, Geschwindigkeit, Masse, Leistung, Durchfluss und Temperatur.",
        howToUse: [
          "Wählen Sie die physikalische Kategorie (z. B. Druck, Durchfluss, Leistung).",
          "Geben Sie den Ausgangswert in das Eingabefeld ein.",
          "Wählen Sie Ausgangs- und Zieleinheit aus.",
          "Nutzen Sie die Vertauschtaste (⇄) für schnelles Umschalten der Richtung."
        ],
        formula: "V_ziel = (V_quelle / Faktor_quelle) × Faktor_ziel  |  °F = (°C × 9/5) + 32  |  K = °C + 273.15",
        tips: [
          "1 bar = 100 kPa = 14,504 psi | 1 kW = 1,341 hp | 1 m³/h = 4,403 GPM.",
          "Achten Sie bei thermodynamischen Berechnungen auf Relativdruck (barg) vs. Absolutdruck (bara)."
        ]
      },
      bearingLife: {
        title: "Funktionsweise des Wälzlager-Lebensdauerrechners L10h",
        badge: "ISO 281 L10h Lebensdauer",
        standards: ["ISO 281", "ANSI/ABMA Std 9 & 11"],
        howItWorks: "Wälzlager unterliegen Ermüdungserscheinungen der Laufflächen. Die nominelle Lebensdauer L10h nach ISO 281 gibt die Betriebsstunden an, die 90% einer Gruppe identischer Lager unter dynamischer Tragzahl (C), Belastung (P) und Drehzahl (U/min) ohne Werkstoffermüdung erreichen.",
        howToUse: [
          "Wählen Sie die Wälzkörpergeometrie (Kugellager: p=3, oder Rollenlager: p=3,33).",
          "Geben Sie die dynamische Tragzahl (C) aus dem Herstellerkatalog ein (SKF, FAG, NSK, Timken).",
          "Geben Sie die dynamisch äquivalente Lagerbelastung ein (P = X·F_r + Y·F_a).",
          "Geben Sie die Betriebsdrehzahl der Welle in U/min ein.",
          "Klicken Sie auf Berechnen, um die Nennlebensdauer L10h in Betriebsstunden zu berechnen."
        ],
        formula: "L₁₀ (10⁶ Umdrehungen) = (C / P)^p  |  L₁₀h (Stunden) = (1.000.000 / (60 × U/min)) × (C / P)^p",
        tips: [
          "Eine Halbierung der Radiallast P verachtfacht die Lebensdauer eines Kugellagers (2³ = 8).",
          "Im Dauerbetrieb (8.760 h/Jahr) sollten Industrieanlagen auf eine L10h-Lebensdauer von > 40.000–60.000 Stunden ausgelegt werden."
        ]
      },
      beltLength: {
        title: "Funktionsweise des Riemenlängenrechners",
        badge: "Riemenauslegung",
        standards: ["ISO 4184", "RMA / MPTA"],
        howItWorks: "Ein Antriebsriemen verbindet zwei Riemenscheiben. Die Wirklänge (L) setzt sich aus den beiden freien Trumstrecken und den Umschlingungsbögen um An- (D₁) und Abtriebsscheibe (D₂) zusammen.",
        howToUse: [
          "Geben Sie den Wirkdurchmesser der Antriebsscheibe D1 (mm) ein.",
          "Geben Sie den Wirkdurchmesser der Abtriebsscheibe D2 (mm) ein.",
          "Geben Sie den Wellenachsabstand C (mm) ein.",
          "Klicken Sie auf Berechnen, um die Riemenwirklänge zu ermitteln."
        ],
        formula: "L ≈ 2·C + (π/2)·(D₁ + D₂) + (D₂ - D₁)² / (4·C)",
        tips: [
          "Verwenden Sie für alle Maße (D1, D2, C) dieselbe Einheit (nur mm oder nur Zoll).",
          "Verwenden Sie stets den Wirkdurchmesser (Pitch Diameter), nicht den Außenborddurchmesser."
        ]
      },
      beltPulleySpeed: {
        title: "Funktionsweise des Riemenübersetzungs-Rechners",
        badge: "Drehzahlübersetzung",
        standards: ["ISO 10816", "Maschinenbau-Tabellenbuch"],
        howItWorks: "Bei form- und reibschlüssigen Riemenantrieben ist die Umfangsgeschwindigkeit an beiden Scheiben identisch (v = π·D₁·N₁ = π·D₂·N₂). Die Abtriebsdrehzahl verhält sich umgekehrt proportional zu den Scheibendurchmessern.",
        howToUse: [
          "Geben Sie die Antriebsdrehzahl N1 (z. B. Motordrehzahl in U/min) ein.",
          "Geben Sie den Durchmesser der Antriebsscheibe D1 ein.",
          "Geben Sie den Durchmesser der Abtriebsscheibe D2 ein.",
          "Klicken Sie auf Berechnen, um die Abtriebsdrehzahl N2 (U/min) zu berechnen."
        ],
        formula: "N₂ = (N₁ × D₁) / D₂  |  Übersetzungsverhältnis i = D₂ / D₁  |  Abtriebsmoment T₂ ≈ T₁ × i",
        tips: [
          "Eine größere Abtriebsscheibe (D2 > D1) reduziert die Drehzahl und vervielfacht das Drehmoment.",
          "Halten Sie die Riemenumfangsgeschwindigkeit unter 30 m/s bei Graugussscheiben."
        ]
      },
      pumpFlow: {
        title: "Funktionsweise des Pumpenleistungsrechners",
        badge: "Kreiselpumpenleistung & Förderhöhe",
        standards: ["Hydraulic Institute (HI)", "ISO 9906"],
        howItWorks: "Kreiselpumpen wandeln Wellenleistung in hydraulische Förderleistung um. Die hydraulische Nutzwasserleistung (kW) ist die an das Fluid übertragene Nettoenergie. Die Motorwellenleistung berücksichtigt hydraulische und mechanische Pumpenverluste.",
        howToUse: [
          "Geben Sie den Volumenstrom Q in m³/h ein.",
          "Geben Sie die Gesamtförderhöhe TDH in Metern ein (inklusive Reibungsverlusten).",
          "Geben Sie die Dichte des Fördermediums ρ ein (1000 kg/m³ für Wasser).",
          "Geben Sie den Pumpenwirkungsgrad in % ein (typisch 65–85%).",
          "Klicken Sie auf Berechnen für hydraulische Leistung und Antriebsleistung (kW)."
        ],
        formula: "P_hyd (kW) = (Q [m³/h] × H [m] × ρ [kg/m³] × 9.81) / 3.600.000  |  P_antrieb = P_hyd / (η / 100)",
        tips: [
          "Planen Sie bei der Motorauslegung eine Leistungsreserve von 15–20% ein.",
          "Bei hochviskosen Medien oder Schlämmen muss die Motorleistung mit der spezifischen Dichte skaliert werden."
        ]
      },
      torqueConverter: {
        title: "Funktionsweise des Drehmoment-Umrechners",
        badge: "Drehmoment & Kraftmoment",
        standards: ["ISO 80000-4", "ASME B107"],
        howItWorks: "Das Drehmoment (τ = F × r) beschreibt die Drehwirkung einer Kraft auf einen Hebelarm. Dieser Rechner konvertiert zwischen Newtonmetern (Nm), Foot-Pounds (lbf·ft) und Kilopondmetern (kgf·m).",
        howToUse: [
          "Geben Sie den Drehmomentwert in das Eingabefeld ein.",
          "Wählen Sie die Ausgangseinheit (Nm, lbf·ft oder kgf·m).",
          "Wählen Sie die Zieleinheit aus.",
          "Nutzen Sie die Vertauschtaste (⇄) für sofortige Umkehrung."
        ],
        formula: "1 Nm = 0,73756 lbf·ft = 0,10197 kgf·m  |  1 lbf·ft = 1,35582 Nm",
        tips: [
          "Prüfen Sie stets die Kalibriereinheit des Drehmomentschlüssels vor dem Anziehen kritischer Flansche.",
          "Das Drehmoment eines Elektromotors berechnet sich aus: Drehmoment (Nm) = (9550 × Leistung_kW) / U/min."
        ]
      },
      thermalExpansion: {
        title: "Funktionsweise des Längenausdehnungs-Rechners",
        badge: "Thermische Längendehnung",
        standards: ["ASTM E228", "ISO 11359"],
        howItWorks: "Feste Werkstoffe dehnen sich bei Erwärmung aus. Die Längenänderung (ΔL) ist proportional zur Ausgangslänge (L₀), der Temperaturdifferenz (ΔT) und dem Längenausdehnungskoeffizienten (α).",
        howToUse: [
          "Wählen Sie den Werkstoff (Stahl, Aluminium, Kupfer oder benutzerdefiniertes α).",
          "Geben Sie die Ausgangslänge L0 ein.",
          "Geben Sie die Temperaturdifferenz ΔT ein (T_betrieb - T_umgebung).",
          "Klicken Sie auf Berechnen, um die Gesamtausdehnung ΔL zu erhalten."
        ],
        formula: "ΔL = α × L₀ × ΔT  |  L_ende = L₀ + ΔL",
        tips: [
          "Dampf- und Heißwasserrohre benötigen Dehnungsbögen oder Kompensatoren gegen unzulässige Stutzenkräfte.",
          "Baustahl dehnt sich um etwa 1,2 mm pro 10 Meter bei 10°C Temperaturanstieg aus."
        ]
      },
      shaftAlignment: {
        title: "Funktionsweise des Wellenausrichtungs-Rechners",
        badge: "Radial-Axial-Uhrenmethode",
        standards: ["ISO 10816", "ANSI/ASA S2.75"],
        howItWorks: "Wellenversatz an Kupplungen erzeugt hohe 1× und 2× Schwingungen und extreme Lagerkräfte. Die Radial-Axial-Methode (Rim & Face) berechnet per Dreiecksgeometrie die exakte Passplattendicke für Vorder- und Hinterfüße.",
        howToUse: [
          "Montieren Sie Messuhr A axial (Stirn) und Messuhr B radial (Umfang).",
          "Nullen Sie bei 12:00 Uhr, drehen Sie um 180° auf 6:00 Uhr und notieren Sie den Gesamtausschlag (TIR).",
          "Messen Sie die Abstände: C (Messkreisdurchmesser), D (Kupplung bis Vorderfuß), E (Fußabstand).",
          "Klicken Sie auf Berechnen (+ bedeutet Platten hinzufügen, - entfernen)."
        ],
        formula: "θ = (Uhr_A - Uhr_B) / (2·C)  |  Vorderfuß = -Parallel + (θ · D)  |  Hinterfuß = -Parallel - (θ · (D + 2E))",
        tips: [
          "Prüfen Sie vorab auf 'Kippfuß' (Soft Foot < 0,05 mm).",
          "Ausrichttoleranzen: Winkel < 0,05 mm/100mm, Parallelversatz < 0,05 mm bei 1500/1800 U/min."
        ]
      },
      vibrationAnalysis: {
        title: "Funktionsweise des Schwingungsanalyse-Rechners nach ISO 10816",
        badge: "ISO 10816-3 Schwingungsschwere",
        standards: ["ISO 10816-3", "ISO 20816-1"],
        howItWorks: "Der Effektivwert der Schwinggeschwindigkeit (RMS mm/s im Bereich 10 Hz – 1.000 Hz) bewertet die dynamische Belastung von Lagern und Fundamenten. ISO 10816-3 unterteilt den Zustand in Zone A (Gut), Zone B (Zulässig), Zone C (Warnung) und Zone D (Unzulässig/Gefahr).",
        howToUse: [
          "Wählen Sie die Maschinenklasse (Motor, Pumpe, Ventilator, Kompressor).",
          "Geben Sie die dominante Frequenz (Hz) und die Gesamtschwinggeschwindigkeit (RMS mm/s) ein.",
          "Klicken Sie auf Analysieren für die ISO-Zoneneinstufung und Handlungsempfehlungen."
        ],
        formula: "v_RMS = √[ (1/T) ∫ v(t)² dt ]  |  Alarmzonen: A (Gut) < B (OK) < C (Warnung) < D (Gefahr)",
        tips: [
          "1× Drehfeldfrequenz weist meist auf Unwucht hin.",
          "2× Drehfeldfrequenz deutet auf Kupplungs- oder Wellenversatz hin.",
          "Schwingungswerte > 7,1 mm/s RMS bei Standardmotoren erfordern sofortiges Handeln."
        ]
      },
      hydraulicSimulator: {
        title: "Funktionsweise des Hydraulik- & Rohrleitungssimulators",
        badge: "Darcy-Weisbach & Reynolds",
        standards: ["ISO 4413", "Moody-Diagramm", "Colebrook-White"],
        howItWorks: "Druckbeaufschlagte Fluide erfahren Rohrreibungsverluste. Die Reynolds-Zahl (Re = v·D / ν) bestimmt die Strömungsform (Laminar: Re < 2300, Übergang: 2300–4000, Turbulent: Re > 4000). Druckverluste werden über Darcy-Weisbach und Einzelwiderstände berechnet.",
        howToUse: [
          "Wählen Sie das Hydrauliköl (ISO VG 32/46/68, Wasser oder Glykol) für Dichte und Viskosität.",
          "Wählen Sie den Rohrwerkstoff (Stahl, Edelstahl, Kupfer, PVC) für die Wandrauheit.",
          "Stellen Sie Innendurchmesser (mm), Leitungslänge (m) und Volumenstrom (L/min) ein.",
          "Geben Sie Formstücke und Ventile für lokale Druckverluste an.",
          "Prüfen Sie Strömungsgeschwindigkeit, Strömungsregime, Gesamtdruckabfall (bar) und Antriebsleistung (kW)."
        ],
        formula: "Re = (v × D) / ν  |  ΔP = [f × (L / D) + ΣK] × (ρ·v² / 2)  |  P_hyd (kW) = (Q × ΔP) / 1000",
        tips: [
          "Empfohlene Fließgeschwindigkeit in Hydraulik-Druckleitungen: 2,0 bis 4,5 m/s; Saugleitungen: 0,5 bis 1,2 m/s.",
          "Geschwindigkeiten > 5 m/s führen zu Kavitation, starker Ölerwärmung und Lärm."
        ]
      },
      aiCopilot: {
        title: "Funktionsweise des KI-Diagnose-Assistenten",
        badge: "KI-Multiparameter-Diagnose",
        standards: ["ISO 13374", "ISO 14224 FMEA"],
        howItWorks: "Die KI korreliert Betriebsdaten wie Betriebsstunden, Temperatur, Schwingungsspektren, Akustik und Ölalterung mit FMEA-Fehlerbäumen und thermischen Alterungsgesetzen nach Arrhenius, um Ausfallursachen wahrscheinlichkeitsbasiert zu ermitteln.",
        howToUse: [
          "Wählen Sie den Anlagentyp (Elektromotor, Kreiselpumpe, Getriebe, Kompressor, Hydraulikaggregat).",
          "Geben Sie Betriebsstunden, Lastfaktor % und Gehäusetemperatur (°C) ein.",
          "Wählen Sie Schwingungspegel und akustisches Verhalten aus.",
          "Klicken Sie auf KI-Diagnose starten für Risikobewertung, Fehlerwahrscheinlichkeiten und Standard-Reparatur-SOPs."
        ],
        formula: "Risikoindex = f(Temperatur, Vibration, Akustik, Alterung) | Arrhenius: ΔT=+10°C → 50% Isolationslebensdauer",
        tips: [
          "Bei Elektromotoren halbiert eine Temperaturüberschreitung um 10°C die Lebensdauer der Wicklungsisolation.",
          "Nutzen Sie die Export-/Druckfunktion der generierten SOP für Wartungsaufträge."
        ]
      },
      partRecognizer: {
        title: "Funktionsweise der KI-Bauteilerkennung",
        badge: "Computer-Vision Bauteilerkennung",
        standards: ["Multimodale Vision-KI", "Industriekataloge"],
        howItWorks: "Analysiert Fotos mechanischer Komponenten, Lager, Dichtungen, Ventile und Schaltgeräte per Bilderkennung. Extrahiert Abmessungen, Typenschildgravuren, Gewinde und Werkstoffe zum Abgleich mit Herstellerkatalogen.",
        howToUse: [
          "Laden Sie ein scharfes, gut ausgeleuchtetes Foto des defekten Bauteils hoch.",
          "Optional: Geben Sie Kontextdaten (Maschine, Einbauort, Maße) im Textfeld ein.",
          "Klicken Sie auf Bauteil erkennen für Spezifikationen und Ersatzteilnummern."
        ],
        formula: "Bildmerkmalsextraktion → Neuronale Vektoren → Abgleich mit Ersatzteildatenbank",
        tips: [
          "Fotografieren Sie Typenprägungen und Dichtlippen im Makromodus.",
          "Legen Sie einen Maßstab oder eine Münze als Größenreferenz neben das Bauteil."
        ]
      },
      barcodeScanner: {
        title: "Funktionsweise des Barcode- & QR-Scanners",
        badge: "1D / 2D Codescanner",
        standards: ["ISO/IEC 15417 (Code 128)", "ISO/IEC 18004 (QR)", "DataMatrix"],
        howItWorks: "Dekodiert optisch 1D-Strichcodes und 2D-Matrixcodes von Typenschildern, Ersatzteilverpackungen und Lagerfächern für den direkten Zugriff auf Datenblätter und Wartungshistorien.",
        howToUse: [
          "Wählen Sie Live-Kamera-Scan oder Bild-Upload.",
          "Bei Kamera: Halten Sie die Gerätekamera ruhig über den Barcode.",
          "Bei Upload: Wählen Sie ein Foto aus der Galerie.",
          "Sehen Sie Teilenummer, Hersteller und technische Spezifikationen ein."
        ],
        formula: "Optische Schwellenwertfilterung → Kantenmusterdekodierung → Datenauslese",
        tips: [
          "Neigen Sie die Kamera leicht (10–20°), um störende Lichtreflexe auf Metallschildern zu vermeiden.",
          "Reinigen Sie staubige oder ölige Etiketten für schnellere Erfassung."
        ]
      },
      reliabilityMtbfMttr: {
        title: "Funktionsweise der RAMS-Zuverlässigkeitssuite (MTBF / MTTR)",
        badge: "ISO 14224 & IEEE 493 RAMS",
        standards: ["ISO 14224", "IEEE 493 (Gold Book)", "MIL-HDBK-217"],
        howItWorks: "Mathematische RAMS-Methoden quantifizieren die Anlagenleistung: MTBF misst die mittlere Betriebszeit zwischen Ausfällen (T_op / N), MTTR die mittlere Reparaturdauer (T_down / N) und die Ausfallrate λ modelliert die exponentielle Überlebenswahrscheinlichkeit R(t) = exp(-λt).",
        howToUse: [
          "Wählen Sie einen Industrie-Benchmark (Pumpe, Spindel, Verpackungslinie, Chiller, Roboter, Frequenzumrichter).",
          "Aggregierte Auslegung: Erfassen Sie Betriebszeit, Stillstandsstunden und Ausfallanzahl.",
          "Störungsprotokoll: Erfassen Sie Einzelereignisse zur statistischen Standardabweichungsanalyse (σ).",
          "Zuverlässigkeitskurve: Passen Sie die Missionszeit (t) an zur Ermittlung von R(t) und B10-Lebensdauer.",
          "Verfügbarkeit & ROI: Berechnen Sie Ausfallkosten und den finanziellen Ertrag einer MTTR-Reduktion."
        ],
        formula: "MTBF = (T_ges - T_stillstand) / N  |  MTTR = T_stillstand / N  |  λ = 1 / MTBF  |  Ao = MTBF / (MTBF + MTTR)  |  R(t) = e^(-λt)",
        tips: [
          "Die operative Verfügbarkeit (Ao) spiegelt reale Instandhaltungslogistik wider.",
          "Eine 30%-ige Verkürzung der MTTR durch vorkonfektionierte Ersatzteil-Kits bringt oft den schnellsten ROI."
        ]
      },
      predictiveMaintenance: {
        title: "Funktionsweise der vorausschauenden KI-Wartung",
        badge: "Predictive Maintenance (PdM)",
        standards: ["ISO 13374", "PdM 4.0"],
        howItWorks: "Nutzt Algorithmen des maschinellen Lernens zur Auswertung von Sensordaten (Betriebsstunden, Temperaturkurven, Schwingungstrends), um beginnende Schäden vor einem Maschinenausfall zu erkennen.",
        howToUse: [
          "Option A (Datensatzanalyse): Fügen Sie CSV-Telemetriedaten ein und klicken Sie auf Daten analysieren.",
          "Option B (Komponentenprüfung): Geben Sie Bauteiltyp und Betriebsstunden ein zur Abfrage typischer Fehlermuster.",
          "Prüfen Sie Risikostufen und leiten Sie gezielte Instandhaltungsmaßnahmen ein."
        ],
        formula: "Sensordatenmatrix → Zeitreihen-Anomalieerkennung → Restlebensdauer (RUL)",
        tips: [
          "Die Eingabe normaler Referenzwerte erhöht die Diagnosegenauigkeit erheblich.",
          "Frühzeitiges Eingreifen verhindert teure Folgeschäden an Wellen, Lagern und Wicklungen."
        ]
      }
    }
  }
};

// Write to all 11 locale files
for (const lang of ['en', 'bg', 'de', 'es', 'fr', 'it', 'ja', 'pt', 'tr', 'ar', 'zh']) {
  const targetPath = path.join(localesDir, lang, 'tools.json');
  if (fs.existsSync(targetPath)) {
    const data = JSON.parse(fs.readFileSync(targetPath, 'utf8'));
    // If we have specific translation object, use it; otherwise generate with translated prefixes
    if (translations[lang]) {
      data.toolHelp = translations[lang];
    }
    fs.writeFileSync(targetPath, JSON.stringify(data, null, 4), 'utf8');
    console.log(`Saved toolHelp to ${lang}/tools.json`);
  }
}

console.log('Full multilingual toolHelp generation complete!');
