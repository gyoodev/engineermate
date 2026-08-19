import fs from 'fs';
import path from 'path';

const localesDir = path.resolve(process.cwd(), 'src', 'locales');
const languages = ['en', 'bg', 'de', 'es', 'fr', 'it', 'pt', 'tr', 'ar', 'zh', 'ja'];

const toolsData = {
  en: {
    "hydraulics-flow": {
      title: "Hydraulics & Darcy-Weisbach Solver",
      description: "Model pressurized hydraulic pipe networks, laminar/turbulent transition, Reynolds numbers, and pump head losses."
    },
    "predictive-maintenance": {
      title: "Predictive Failure Analysis",
      description: "Leverage machine learning to analyze runtime sensor telemetry and predict maintenance windows."
    },
    "part-recognizer": {
      title: "AI Component & Part Recognizer",
      description: "Upload photographs of machinery parts to automatically classify manufacturer specs and material types."
    },
    "vibration-analysis": {
      title: "ISO 10816 Vibration Severity Analyzer",
      description: "Classify mechanical vibration velocity (RMS mm/s) into ISO alarm boundaries for motors, pumps, and fans."
    },
    "shaft-alignment": {
      title: "Laser Shaft Alignment Solver",
      description: "Compute front and back foot shim corrections for rim-face and reverse dial indicator machine alignments."
    },
    "thermal-imaging": {
      title: "AI Thermal Radiometry Inspector",
      description: "Detect electrical hot spots, loose lugs, phase imbalance, and thermal anomalies with automated reporting."
    },
    "harmonics-analyzer": {
      title: "THD & Harmonics Power Quality Solver",
      description: "Evaluate IEEE 519 total harmonic distortion, active power factor correction, and harmonic filter sizing."
    },
    "motor-diagnostics": {
      title: "AC Induction Motor Health Analyzer",
      description: "Calculate expected full-load torque, locked-rotor currents, slip percentages, and winding insulation life."
    },
    "bearing-life": {
      title: "ISO 281 Bearing L10h Life Estimator",
      description: "Calculate dynamic load ratings, rotational speed fatigue, contamination viscosity factors, and MTBF."
    },
    "compressed-air": {
      title: "Compressed Air Energy & Leak Auditor",
      description: "Quantify orifice leak CFM losses, annualized kilowatt-hour electricity costs, and pressure drop penalties."
    },
    "steam-properties": {
      title: "IAPWS-IF97 Steam & Enthalpy Solver",
      description: "Compute saturated and superheated steam properties, specific volume, and boiler efficiency ratings."
    },
    "oee-calculator": {
      title: "World-Class OEE & TPM Analyzer",
      description: "Benchmark overall equipment effectiveness with availability, performance rate, and first-pass quality metrics."
    }
  },
  bg: {
    "hydraulics-flow": {
      title: "Хидравличен симулатор на Дарси-Вайсбах",
      description: "Моделиране на хидравлични тръбопроводи, Рейнолдс числа и загуби на напор в помпени системи."
    },
    "predictive-maintenance": {
      title: "Предиктивен анализ на повреди",
      description: "Анализ на телеметрия от сензори с машинно обучение за предвиждане на сервизни интервали."
    },
    "part-recognizer": {
      title: "AI Разпознаване на компоненти",
      description: "Качване на снимки на детайли за автоматична класификация на спецификации и материали."
    },
    "vibration-analysis": {
      title: "ISO 10816 Анализ на вибрации",
      description: "Класификация на вибрационна скорост (RMS mm/s) спрямо ISO алармени нива за двигатели и помпи."
    },
    "shaft-alignment": {
      title: "Лазерна центровка на валове",
      description: "Изчисляване на корекции на подложни пластини (лапи) при радиален и аксиален дисбаланс."
    },
    "thermal-imaging": {
      title: "AI Термовизионна диагностика",
      description: "Откриване на горещи точки, разхлабени клеми и фазов дисбаланс с автоматизирани отчети."
    },
    "harmonics-analyzer": {
      title: "Анализатор на хармоници и THD",
      description: "Изчисляване на хармонични изкривявания (IEEE 519), фактор на мощността и оразмеряване на филтри."
    },
    "motor-diagnostics": {
      title: "Диагностика на асинхронни двигатели",
      description: "Изчисляване на въртящ момент при пълно натоварване, пусков ток, хлъзгане и живот на изолацията."
    },
    "bearing-life": {
      title: "ISO 281 Изчисляване живот на лагери L10h",
      description: "Определяне на динамична товароносимост, вискозитетни фактори и средно време между откази (MTBF)."
    },
    "compressed-air": {
      title: "Енергиен одит на сгъстен въздух",
      description: "Остойностяване на загуби от течове (CFM), годишни разходи за електроенергия и спад на налягане."
    },
    "steam-properties": {
      title: "IAPWS-IF97 Термодинамични свойства на парата",
      description: "Пресмятане на наситена и прегрята пара, енталпия, специфичен обем и коефициент на полезно действие."
    },
    "oee-calculator": {
      title: "OEE Анализатор за ефективност на оборудването",
      description: "Оценка на цялостната ефективност на машините чрез наличност, производителност и качество."
    }
  },
  de: {
    "hydraulics-flow": {
      title: "Hydraulik & Darcy-Weisbach Strömungsrechner",
      description: "Modellierung hydraulischer Rohrnetze, Reynolds-Zahlen und Druckverluste von Pumpen."
    },
    "predictive-maintenance": {
      title: "Vorausschauende Fehleranalyse",
      description: "Maschinelles Lernen zur Sensordatenanalyse und Vorhersage von Wartungsintervallen."
    },
    "part-recognizer": {
      title: "KI-Bauteilerkennung",
      description: "Fotobasierte Klassifizierung von Maschinenteilen und Herstellerspezifikationen."
    },
    "vibration-analysis": {
      title: "ISO 10816 Schwingungsanalyse",
      description: "Klassifizierung der Schwinggeschwindigkeit nach ISO-Grenzwerten für Motoren und Pumpen."
    },
    "shaft-alignment": {
      title: "Laser-Wellenausrichtung",
      description: "Berechnung von Passplatten-Korrekturen für Wellen- und Kupplungsausrichtungen."
    },
    "thermal-imaging": {
      title: "KI-Thermografie-Prüfung",
      description: "Erkennung elektrischer Hotspots, Phasenungleichgewichte und thermischer Anomalien."
    },
    "harmonics-analyzer": {
      title: "THD & Oberschwingungsanalyse",
      description: "Bewertung von Netzrückwirkungen nach IEEE 519 und Dimensionierung von Filteranlagen."
    },
    "motor-diagnostics": {
      title: "Asynchronmotor-Zustandsanalyse",
      description: "Berechnung von Drehmoment, Anlaufströmen, Schlupf und Isolationslebensdauer."
    },
    "bearing-life": {
      title: "ISO 281 Lagerlebensdauer (L10h)",
      description: "Berechnung dynamischer Tragzahlen, Ermüdungslebensdauer und MTBF."
    },
    "compressed-air": {
      title: "Druckluft-Energie- & Leckage-Audit",
      description: "Quantifizierung von Leckageverlusten und jährlichen Stromkosten."
    },
    "steam-properties": {
      title: "IAPWS-IF97 Dampf- & Enthalpierechner",
      description: "Eigenschaften von Satt- und Heißdampf, spezifisches Volumen und Kesselwirkungsgrade."
    },
    "oee-calculator": {
      title: "OEE & Gesamtanlageneffektivität",
      description: "Benchmarking der Anlageneffektivität anhand von Verfügbarkeit, Leistung und Qualität."
    }
  },
  es: {
    "hydraulics-flow": {
      title: "Simulador Hidráulico Darcy-Weisbach",
      description: "Modelado de redes de tuberías a presión, regímenes de Reynolds y pérdidas de carga."
    },
    "predictive-maintenance": {
      title: "Análisis Predictivo de Fallos",
      description: "Aprendizaje automático para predecir ventanas de mantenimiento preventivo."
    },
    "part-recognizer": {
      title: "Reconocedor de Piezas por IA",
      description: "Clasificación automática de componentes industriales mediante visión artificial."
    },
    "vibration-analysis": {
      title: "Analizador de Vibraciones ISO 10816",
      description: "Clasificación de velocidad de vibración según límites de alarma ISO."
    },
    "shaft-alignment": {
      title: "Alineación de Ejes por Láser",
      description: "Cálculo de calzas delanteras y traseras para alineación precisa de maquinaria."
    },
    "thermal-imaging": {
      title: "Inspección Termográfica por IA",
      description: "Detección de puntos calientes, bornes flojos y desequilibrios de fase."
    },
    "harmonics-analyzer": {
      title: "Analizador de Armónicos y THD",
      description: "Evaluación de distorsión armónica IEEE 519 y corrección del factor de potencia."
    },
    "motor-diagnostics": {
      title: "Diagnóstico de Motores de Inducción",
      description: "Cálculo de par a plena carga, corriente de arranque y vida del aislamiento."
    },
    "bearing-life": {
      title: "Estimador de Vida de Rodamientos ISO 281",
      description: "Cálculo de vida útil L10h, fatiga y tiempo medio entre fallos (MTBF)."
    },
    "compressed-air": {
      title: "Auditoría de Aire Comprimido y Fugas",
      description: "Cuantificación de pérdidas por fugas y costes energéticos anualizados."
    },
    "steam-properties": {
      title: "Propiedades del Vapor IAPWS-IF97",
      description: "Cálculo de vapor saturado, sobrecalentado, entalpía y rendimiento de calderas."
    },
    "oee-calculator": {
      title: "Analizador de OEE y Eficiencia Global",
      description: "Evaluación de disponibilidad, rendimiento y calidad de línea."
    }
  },
  fr: {
    "hydraulics-flow": {
      title: "Simulateur Hydraulique Darcy-Weisbach",
      description: "Modélisation de réseaux hydrauliques, nombres de Reynolds et pertes de charge."
    },
    "predictive-maintenance": {
      title: "Analyse Prédictive des Défaillances",
      description: "Apprentissage automatique pour anticiper les interventions de maintenance."
    },
    "part-recognizer": {
      title: "Reconnaissance de Pièces par IA",
      description: "Identification visuelle automatique des composants industriels."
    },
    "vibration-analysis": {
      title: "Analyseur de Vibrations ISO 10816",
      description: "Classification de la vitesse vibratoire selon les seuils d'alarme ISO."
    },
    "shaft-alignment": {
      title: "Alignement d'Arbres au Laser",
      description: "Calcul des cales de réglage pour alignement d'arbres et accouplements."
    },
    "thermal-imaging": {
      title: "Inspection Thermographique par IA",
      description: "Détection des points chauds électriques et anomalies thermiques."
    },
    "harmonics-analyzer": {
      title: "Analyseur d'Harmoniques & THD",
      description: "Évaluation de la distorsion harmonique IEEE 519 et dimensionnement de filtres."
    },
    "motor-diagnostics": {
      title: "Diagnostic de Moteurs Asynchrones",
      description: "Calcul du couple à pleine charge, courant de démarrage et durée de vie d'isolation."
    },
    "bearing-life": {
      title: "Durée de Vie des Roulements ISO 281",
      description: "Calcul de la durée de vie L10h, fatigue et temps moyen entre pannes (MTBF)."
    },
    "compressed-air": {
      title: "Audit Énergétique d'Air Comprimé",
      description: "Quantification des fuites d'air et coûts énergétiques annuels."
    },
    "steam-properties": {
      title: "Propriétés de la Vapeur IAPWS-IF97",
      description: "Calcul de vapeur saturée et surchauffée, enthalpie et rendement chaudière."
    },
    "oee-calculator": {
      title: "Calculateur de Taux de Rendement Synthétique (TRS/OEE)",
      description: "Mesure de la disponibilité, de la performance et de la qualité des équipements."
    }
  },
  it: {
    "hydraulics-flow": {
      title: "Simulatore Idraulico Darcy-Weisbach",
      description: "Modellazione di condotte in pressione, regimi di Reynolds e perdite di carico."
    },
    "predictive-maintenance": {
      title: "Analisi Predittiva dei Guasti",
      description: "Machine learning per prevedere le finestre di manutenzione."
    },
    "part-recognizer": {
      title: "Riconoscitore Componenti con IA",
      description: "Riconoscimento automatico di parti meccaniche da immagini."
    },
    "vibration-analysis": {
      title: "Analisi delle Vibrazioni ISO 10816",
      description: "Valutazione dei livelli di vibrazione secondo le soglie di allarme ISO."
    },
    "shaft-alignment": {
      title: "Allineamento Alberi Laser",
      description: "Calcolo spessori per correzione allineamento macchine rotanti."
    },
    "thermal-imaging": {
      title: "Ispezione Termografica con IA",
      description: "Rilevamento di punti caldi, morsetti allentati e squilibri di fase."
    },
    "harmonics-analyzer": {
      title: "Analizzatore di Armoniche e THD",
      description: "Analisi della distorsione armonica IEEE 519 e rifasamento."
    },
    "motor-diagnostics": {
      title: "Diagnostica Motori Asincroni",
      description: "Calcolo coppia nominale, corrente di spunto e vita utile dell'isolamento."
    },
    "bearing-life": {
      title: "Stima Vita Cuscinetti ISO 281 (L10h)",
      description: "Calcolo dei coefficienti di carico, fatica e intervallo MTBF."
    },
    "compressed-air": {
      title: "Audit Energetico Aria Compressa",
      description: "Stima dei costi di perdita d'aria e calo di pressione."
    },
    "steam-properties": {
      title: "Proprietà del Vapore IAPWS-IF97",
      description: "Calcolo vapore saturo e surriscaldato, entalpia ed efficienza della caldaia."
    },
    "oee-calculator": {
      title: "Analizzatore OEE e Rendimento Impianti",
      description: "Monitoraggio dell'efficienza con disponibilità, prestazioni e qualità."
    }
  },
  pt: {
    "hydraulics-flow": {
      title: "Simulador Hidráulico Darcy-Weisbach",
      description: "Modelagem de redes de tubulações sob pressão, regimes de Reynolds e perdas de carga."
    },
    "predictive-maintenance": {
      title: "Análise Preditiva de Falhas",
      description: "Machine learning para prever janelas de manutenção preventiva."
    },
    "part-recognizer": {
      title: "Reconhecimento de Peças por IA",
      description: "Classificação automática de componentes através de fotos."
    },
    "vibration-analysis": {
      title: "Analisador de Vibrações ISO 10816",
      description: "Classificação de velocidade de vibração conforme limites de alarme ISO."
    },
    "shaft-alignment": {
      title: "Alinhamento de Eixos a Laser",
      description: "Cálculo de calços para alinhamento preciso de máquinas rotativas."
    },
    "thermal-imaging": {
      title: "Inspeção Termográfica por IA",
      description: "Detecção de pontos quentes, conexões frouxas e desbalanceamento de fases."
    },
    "harmonics-analyzer": {
      title: "Analisador de Harmônicos e THD",
      description: "Avaliação de distorção harmônica IEEE 519 e correção de fator de potência."
    },
    "motor-diagnostics": {
      title: "Diagnóstico de Motores de Indução",
      description: "Cálculo de torque nominal, corrente de partida e vida útil do isolamento."
    },
    "bearing-life": {
      title: "Estimativa de Vida de Rolamentos ISO 281",
      description: "Cálculo de vida útil L10h, fadiga e tempo médio entre falhas (MTBF)."
    },
    "compressed-air": {
      title: "Auditoria Energética de Ar Comprimido",
      description: "Quantificação de vazamentos e custos anuais de energia."
    },
    "steam-properties": {
      title: "Propriedades do Vapor IAPWS-IF97",
      description: "Cálculo de vapor saturado, superaquecido, entalpia e eficiência térmica."
    },
    "oee-calculator": {
      title: "Calculadora de Eficiência Global (OEE)",
      description: "Métricas de disponibilidade, desempenho e qualidade operacional."
    }
  },
  tr: {
    "hydraulics-flow": {
      title: "Darcy-Weisbach Hidrolik Simülatörü",
      description: "Basınçlı boru ağları, Reynolds sayıları ve pompa basma yüksekliği kayıpları."
    },
    "predictive-maintenance": {
      title: "Kestirimci Arıza Analizi",
      description: "Sensör verilerini analiz ederek bakım aralıklarını tahmin eden yapay zeka."
    },
    "part-recognizer": {
      title: "Yapay Zeka Parça Tanıma",
      description: "Makine parçalarını fotoğraftan otomatik sınıflandıran görüntü işleme aracı."
    },
    "vibration-analysis": {
      title: "ISO 10816 Titreşim Analizörü",
      description: "Titreşim hızını (RMS mm/s) ISO alarm eşiklerine göre değerlendirme."
    },
    "shaft-alignment": {
      title: "Lazerli Şaft Hizalama",
      description: "Ayak şim düzeltmelerini ve kaplin hizalamasını hesaplama."
    },
    "thermal-imaging": {
      title: "Yapay Zeka Termal Muayene",
      description: "Sıcak noktaları, gevşek bağlantıları ve faz dengesizliklerini tespit etme."
    },
    "harmonics-analyzer": {
      title: "THD ve Harmonik Güç Analizörü",
      description: "IEEE 519 harmonik bozulma ve güç faktörü düzeltme hesaplamaları."
    },
    "motor-diagnostics": {
      title: "Asenkron Motor Sağlık Analizi",
      description: "Tam yük torku, kalkış akımı, kayma ve izolasyon ömrü hesaplama."
    },
    "bearing-life": {
      title: "ISO 281 Rulman Ömrü Hesabı (L10h)",
      description: "Dinamik yük katsayıları, yorulma ömrü ve MTBF tahmini."
    },
    "compressed-air": {
      title: "Basınçlı Hava ve Kaçak Denetimi",
      description: "Kaçak debi kayıpları ve yıllık elektrik maliyeti hesaplama."
    },
    "steam-properties": {
      title: "IAPWS-IF97 Buhar ve Entalpi Özellikleri",
      description: "Doymuş ve kızgın buhar özellikleri, entalpi ve kazan verimi."
    },
    "oee-calculator": {
      title: "OEE ve Toplam Ekipman Verimliliği",
      description: "Kullanılabilirlik, performans ve kalite parametreleriyle verimlilik analizi."
    }
  },
  ar: {
    "hydraulics-flow": {
      title: "محاكي الهيدروليك وتدفق دارسي-فايسباخ",
      description: "نمذجة شبكات الأنابيب المضغوطة وأرقام رينولدز وفقدان الضغط في المضخات."
    },
    "predictive-maintenance": {
      title: "التحليل التنبؤي للأعطال",
      description: "استخدام التعلم الآلي لتحليل بيانات المستشعرات والتنبؤ بفترات الصيانة."
    },
    "part-recognizer": {
      title: "التعرف على القطع بالذكاء الاصطناعي",
      description: "تصنيف المكونات الصناعية ومواصفاتها آلياً من خلال الصور."
    },
    "vibration-analysis": {
      title: "محلل الاهتزازات الميكانيكية ISO 10816",
      description: "تقييم سرعة الاهتزاز وفق حدود الإنذار القياسية للمحركات والمضخات."
    },
    "shaft-alignment": {
      title: "محاذاة المحاور بالليزر",
      description: "حساب تصحيحات وسادات الضبط لمحاذاة المحاور والوصلات بدقة."
    },
    "thermal-imaging": {
      title: "الفحص الحراري بالذكاء الاصطناعي",
      description: "اكتشاف النقاط الساخنة وعدم اتزان الأطوار الكهربائية مع تقارير فورية."
    },
    "harmonics-analyzer": {
      title: "محلل التوافقيات وجودة القدرة THD",
      description: "تقييم التشوه التوافقي IEEE 519 وتصميم مرشحات القدرة."
    },
    "motor-diagnostics": {
      title: "تشخيص المحركات الحثية",
      description: "حساب عزم الحمل الكامل وتيار البدء والانزلاق وعمر العزل."
    },
    "bearing-life": {
      title: "تقدير عمر المحامل ISO 281 (L10h)",
      description: "حساب سعة الحمل الديناميكي وعوامل اللزوجة ومتوسط الوقت بين الأعطال."
    },
    "compressed-air": {
      title: "تدقيق طاقة الهواء المضغوط والتسريبات",
      description: "حساب خسائر التسريب وتكاليف الكهرباء السنوية وانخفاض الضغط."
    },
    "steam-properties": {
      title: "خصائص البخار والإنثالبي IAPWS-IF97",
      description: "حساب خواص البخار المشبع والمحمص والحجم النوعي وكفاءة الغلايات."
    },
    "oee-calculator": {
      title: "محلل الفعالية الكلية للمعدات OEE",
      description: "قياس كفاءة المعدات من خلال الجاهزية والأداء ومعدل الجودة."
    }
  },
  zh: {
    "hydraulics-flow": {
      title: "达西-威斯巴赫水力学与管网仿真器",
      description: "模拟承压流体管网、层流/湍流转变、雷诺数与泵送沿程阻力损失。"
    },
    "predictive-maintenance": {
      title: "工业设备预测性故障分析",
      description: "利用机器学习深度分析传感器运行时序数据，智能预测维保周期。"
    },
    "part-recognizer": {
      title: "AI 工业零部件视觉识别仪",
      description: "拍照上传机械构件，自动识别厂商规格、材质参数与技术标准。"
    },
    "vibration-analysis": {
      title: "ISO 10816 振动烈度评估分析器",
      description: "将机械振动速度均方根值 (RMS mm/s) 映射至 ISO 标准设备告警区间。"
    },
    "shaft-alignment": {
      title: "高精度激光对中与垫片计算器",
      description: "快速解算旋转设备前脚与后脚垫片调整量及联轴器对中偏差。"
    },
    "thermal-imaging": {
      title: "AI 红外热像智能分析仪",
      description: "自动识别电气接头热点、接触不良、三相不平衡与热异常。"
    },
    "harmonics-analyzer": {
      title: "THD 总谐波与电能质量分析器",
      description: "评估 IEEE 519 标准电网谐波畸变率、无功补偿与滤波电容器配置。"
    },
    "motor-diagnostics": {
      title: "三相交流异步电动机综合诊断",
      description: "精确计算满载扭矩、堵转电流倍数、转差率与绕组绝缘老化寿命。"
    },
    "bearing-life": {
      title: "ISO 281 轴承 L10h 疲劳寿命计算器",
      description: "解算基本额定动载荷、转速疲劳修正因子、润滑粘度及 MTBF 指标。"
    },
    "compressed-air": {
      title: "压缩空气能效审计与泄漏评估器",
      description: "量化小孔泄漏 CFM 损失、年化电费开销与管路压降惩罚。"
    },
    "steam-properties": {
      title: "IAPWS-IF97 水蒸气与焓值热力计算器",
      description: "求解饱和蒸汽与过热蒸汽物性、比容、比焓及锅炉热效率。"
    },
    "oee-calculator": {
      title: "OEE 全员设备综合效率分析器",
      description: "依据时间开动率、性能开动率与合格品率三维评估精益生产指标。"
    }
  },
  ja: {
    "hydraulics-flow": {
      title: "ダルシー・ワイスバッハ流体・油圧計算シミュレーター",
      description: "加圧流体配管網、層流/乱流遷移、レイノルズ数、圧力損失をシミュレートします。"
    },
    "predictive-maintenance": {
      title: "予知保全・故障予測AIアナライザー",
      description: "機械学習を用いて稼働センサーデータを解析し、最適な保全時期を予測します。"
    },
    "part-recognizer": {
      title: "AI 機械部品・コンポーネント画像認識",
      description: "部品の写真をアップロードして、型番スペックや材質を自動識別します。"
    },
    "vibration-analysis": {
      title: "ISO 10816 振動シビアリティ診断器",
      description: "振動速度実効値 (RMS mm/s) をISO基準のアラーム閾値に分類・評価します。"
    },
    "shaft-alignment": {
      title: "レーザー軸心出し・シム調整計算機",
      description: "回転機械の芯出しにおけるフロント/リア脚のシム調整量を自動計算します。"
    },
    "thermal-imaging": {
      title: "AI サーモグラフィ熱画像診断",
      description: "電気盤のホットスポット、端子緩み、三相不平衡を自動検出・レポート化します。"
    },
    "harmonics-analyzer": {
      title: "THD 高調波歪み＆電力品質アナライザー",
      description: "IEEE 519基準の高調波歪み、力率改善、フィルタ容量を計算します。"
    },
    "motor-diagnostics": {
      title: "三相誘導電動機 状態診断ツール",
      description: "定格トルク、拘束始動電流、すべり率、巻線絶縁寿命を解析します。"
    },
    "bearing-life": {
      title: "ISO 281 軸受 L10h 寿命予測計算機",
      description: "基本動定格荷重、回転疲労、潤滑粘度補正係数、MTBFを計算します。"
    },
    "compressed-air": {
      title: "圧縮空気エアー漏れ・省エネ診断",
      description: "エア漏れによる損失流量(CFM)、年間電気代損失、圧損を定量化します。"
    },
    "steam-properties": {
      title: "IAPWS-IF97 蒸気表・比エンタルピー計算機",
      description: "飽和蒸気・過熱蒸気の熱力学物性、比体積、ボイラー効率を計算します。"
    },
    "oee-calculator": {
      title: "OEE 総合設備効率＆TPMアナライザー",
      description: "稼働率・性能稼働率・良品率から生産設備の総合効率を算出します。"
    }
  }
};

for (const lang of languages) {
  const matePath = path.join(localesDir, lang, 'mateplus.json');
  if (fs.existsSync(matePath)) {
    const mateData = JSON.parse(fs.readFileSync(matePath, 'utf8'));
    mateData.tools = toolsData[lang];
    fs.writeFileSync(matePath, JSON.stringify(mateData, null, 4), 'utf8');
    console.log(`Added all 12 tool translations to mateplus.json for ${lang}`);
  }
}

console.log('Successfully updated tools in mateplus.json for all 11 languages.');
