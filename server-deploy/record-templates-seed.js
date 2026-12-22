// Modèles de rapports orthopédiques livrés au premier démarrage (une seule
// fois : les supprimer ne les fait pas revenir). Ce sont des points de départ,
// modifiables dans « Modèles de rapports ».
//
// Syntaxe commune au front (PatientDetail.jsx) :
//  - {{animal}} {{espece}} {{race}} {{age}} {{sexe}} {{poids}} {{date}} sont
//    remplacés par la fiche ; une valeur inconnue devient un champ [..].
//  - [texte] est un champ à compléter : Tab / Maj+Tab sautent de l'un à l'autre
//    et sélectionnent le texte entre crochets pour le remplacer d'une frappe.

const ORTHO_TEMPLATES = [
  {
    name: 'Consulta ortopédica — claudicación',
    recordType: 'Consultation',
    title: 'Consulta ortopédica — claudicación [miembro]',
    description: `Motivo: claudicación del miembro [torácico/pélvico] [izquierdo/derecho] desde hace [tiempo], de aparición [repentina/progresiva].
Anamnesis: [traumatismo: sí/no], [evolución], [tratamientos previos y respuesta].

Examen general: {{poids}} kg, estado general [bueno], temperatura [..] °C.

Examen estático: [distribución del peso, atrofia muscular, deformidades].
Examen dinámico: claudicación [x/5] al paso, [x/5] al trote, [con apoyo/sin apoyo de forma intermitente/permanente].

Palpación y manipulación:
- Dedos / carpo / tarso: [sin particularidades]
- Codo: [sin particularidades / dolor en flexión y extensión, derrame]
- Hombro: [sin particularidades / dolor, prueba del bíceps]
- Cadera: [sin particularidades / dolor en extensión, Ortolani [positivo/negativo]]
- Rodilla: cajón [positivo/negativo], compresión tibial [positiva/negativa], rótula [estable / luxación medial de grado ..], derrame [sí/no]
- Columna: [sin particularidades / dolor lumbosacro]
Examen neurológico: [propiocepción y reflejos normales].

Diagnóstico por imágenes: [radiografías realizadas, proyecciones, conclusiones].
Hipótesis / diagnóstico: [..]`,
    treatment: `- [Antiinflamatorio: meloxicam 0,1 mg/kg PO SID] durante [..] días
- [Analgésico complementario]
- Reposo: [solo salidas con correa corta] durante [..] semanas
- Estudios complementarios propuestos: [..]
- Control en [..] semanas`,
  },
  {
    name: 'TPLO — rotura del ligamento cruzado craneal',
    recordType: 'Chirurgie',
    title: 'TPLO de rodilla [izquierda/derecha]',
    description: `Indicación: rotura [completa/parcial] del ligamento cruzado craneal de la rodilla [izquierda/derecha], claudicación desde hace [tiempo].
Evaluación preoperatoria: cajón [positivo/negativo], compresión tibial [positiva/negativa], chasquido meniscal [sí/no].
Radiografías: TPA preoperatorio [..]°, artrosis [ausente/leve/moderada/grave].

Anestesia: [protocolo], ASA [..]. Profilaxis antibiótica: [cefazolina 22 mg/kg IV].
Exploración articular mediante [artrotomía medial/artroscopia]: ligamento cruzado craneal [rotura completa/parcial], menisco medial [intacto / lesionado → meniscectomía parcial / liberación].
Osteotomía radial [..] mm, rotación [..] mm.
Implantes: placa TPLO [marca, tamaño], [..] tornillos [tipo/diámetro].
TPA posoperatorio: [..]°.
Cierre por planos, piel: [sutura intradérmica continua/grapas].

Radiografías posoperatorias: implantes en posición, [comentario].
Complicaciones intraoperatorias: [ninguna].`,
    treatment: `- [Meloxicam 0,1 mg/kg PO SID] durante [10] días
- [Gabapentina 10 mg/kg PO BID] durante [7] días
- Collar isabelino hasta el retiro de los puntos
- Reposo estricto en jaula/corral durante 6 semanas, salidas con correa corta 3 × 10 min/día
- Crioterapia 3 × 10 min/día durante 3 días
- Control de la herida y retiro de puntos el día [12-14]
- Control radiográfico a las 6-8 semanas
- Fisioterapia: [iniciar el día ..]`,
  },
  {
    name: 'Luxación medial de rótula — corrección quirúrgica',
    recordType: 'Chirurgie',
    title: 'Corrección de luxación medial de rótula [izquierda/derecha]',
    description: `Indicación: luxación medial de rótula de grado [I-IV] en rodilla [izquierda/derecha], [claudicación intermitente / ausencia de apoyo].
Evaluación: ligamento cruzado craneal [estable/inestable], [deformidades óseas asociadas].

Anestesia: [protocolo], ASA [..]. Profilaxis antibiótica: [cefazolina 22 mg/kg IV].
Artrotomía lateral: cartílago [estado], tróclea [profundidad].
Procedimientos realizados:
- Trocleoplastia [en bloque / en cuña / por abrasión]: [..]
- Transposición de la tuberosidad tibial: [..] mm lateralmente, fijación con [..] clavijas [diámetro] [± banda de tensión]
- [Imbricación capsular lateral / desmotomía medial]
Rótula estable en flexión y extensión al finalizar la intervención: [sí].
Cierre por planos, piel: [..].

Radiografías posoperatorias: [implantes en posición, alineación].
Complicaciones intraoperatorias: [ninguna].`,
    treatment: `- [Meloxicam 0,1 mg/kg PO SID] durante [10] días
- [Analgésico complementario]
- Collar isabelino hasta el retiro de los puntos
- Reposo estricto durante 6 semanas, salidas con correa corta
- Control de la herida y retiro de puntos el día [12-14]
- Control radiográfico a las 6-8 semanas`,
  },
  {
    name: 'Osteosíntesis de fractura',
    recordType: 'Chirurgie',
    title: 'Osteosíntesis — fractura de [hueso] [izquierdo/derecho]',
    description: `Circunstancias: [accidente de tránsito/caída/..], el [fecha]. Tiempo hasta la cirugía: [..].
Evaluación: fractura [abierta/cerrada] [diafisaria/metafisaria/articular] [transversal/oblicua/conminuta] de [hueso] [izquierdo/derecho]. Lesiones asociadas: [evaluación torácica, otras].

Anestesia: [protocolo], ASA [..]. Profilaxis antibiótica: [cefazolina 22 mg/kg IV].
Abordaje: [..].
Reducción [abierta/«open but do not touch»/cerrada], [anatómica/alineación].
Implantes: [tipo de placa, tamaño, cantidad de orificios] + [..] tornillos [tipo/diámetro], [clavo intramedular / clavijas / cerclajes / fijador externo].
Estabilidad obtenida: [buena].
Cierre por planos, piel: [..].

Radiografías posoperatorias: [reducción, posición de los implantes].
Complicaciones intraoperatorias: [ninguna].`,
    treatment: `- [Meloxicam 0,1 mg/kg PO SID] durante [10] días
- [Analgésico complementario]
- [Antibiótico si la fractura es abierta]
- Collar isabelino hasta el retiro de los puntos
- Reposo estricto durante [6-8] semanas, salidas con correa corta
- Control de la herida y retiro de puntos el día [12-14]
- Control radiográfico a las 6 semanas`,
  },
  {
    name: 'Resección de cabeza y cuello femoral (FHO)',
    recordType: 'Chirurgie',
    title: 'Resección de cabeza y cuello femoral [izquierda/derecha]',
    description: `Indicación: [luxación coxofemoral irreductible / Legg-Calvé-Perthes / fractura de cabeza femoral / coxartrosis] [izquierda/derecha].

Anestesia: [protocolo], ASA [..]. Profilaxis antibiótica: [cefazolina 22 mg/kg IV].
Abordaje craneolateral de la cadera. Osteotomía del cuello femoral con [sierra oscilante/osteótomo], regularización del corte y comprobación por palpación y movilización de la ausencia de bordes residuales.
[Interposición muscular: sí/no].
Cierre por planos, piel: [..].

Radiografías posoperatorias: [osteotomía completa, sin esquirlas].
Complicaciones intraoperatorias: [ninguna].`,
    treatment: `- [Meloxicam 0,1 mg/kg PO SID] durante [10-14] días
- [Gabapentina 10 mg/kg PO BID] durante [7] días
- Movilización PRECOZ: marcha con correa desde el día [2-3], movilización pasiva 3 veces al día
- Fisioterapia recomendada
- Control de la herida y retiro de puntos el día [12-14]
- Control de recuperación funcional a las 4-6 semanas`,
  },
  {
    name: 'Detección de displasia de caderas / codos',
    recordType: 'Examen',
    title: 'Detección de displasia de [caderas/codos]',
    description: `{{animal}}, {{espece}} {{race}}, {{sexe}}, {{age}}, {{poids}} kg. Microchip: [n.º].
Sedación: [protocolo].

Caderas (proyección VD en extensión):
- Izquierda: ángulo de Norberg [..]°, congruencia [..], artrosis [ausente/..]
- Derecha: ángulo de Norberg [..]°, congruencia [..], artrosis [ausente/..]
Estadio FCI: [A/B/C/D/E]  [PennHIP DI: I [..] / D [..]]

Codos (proyecciones laterales en flexión [± craneocaudal]):
- Izquierdo: [osteofitos .. mm, esclerosis subtroclear, PCM, NUPA]
- Derecho: [..]
Grado IEWG: [0/1/2/3]

Conclusión: [..]`,
    treatment: `- Radiografías [enviadas para lectura oficial a ..]
- Recomendaciones: [control del peso, actividad adaptada]
- [Seguimiento propuesto]`,
  },
  {
    name: 'Control posoperatorio a los 10-15 días',
    recordType: 'Consultation',
    title: 'Control posoperatorio, día [..] — [intervención]',
    description: `Intervención: [..] el [fecha].
Propietario: [cumplió el reposo sí/no], apetito [bueno], [tratamiento administrado correctamente].

Examen: {{poids}} kg. Apoyo [completo/parcial/ausente], claudicación [x/5].
Herida: [limpia, seca, cicatrización adecuada / eritema, seroma, dehiscencia].
Retiro de [puntos/grapas]: [sí].
Palpación de la zona: [dolor ausente/moderado], [movilidad articular ..].

Conclusión: evolución [favorable].`,
    treatment: `- [Fin del tratamiento antiinflamatorio / continuar ..]
- Mantener el reposo [estricto] hasta el control radiográfico de las 6-8 semanas
- [Fisioterapia: ejercicios ..]
- Próximo control: [fecha]`,
  },
  {
    name: 'Control radiográfico a las 6-8 semanas',
    recordType: 'Examen',
    title: 'Control radiográfico a las [..] semanas — [intervención]',
    description: `Intervención: [..] el [fecha] ([..] semanas).
Examen: {{poids}} kg, apoyo [completo], claudicación [x/5], atrofia muscular [..].
Movilidad articular: [..], dolor: [ausente].

Radiografías (proyecciones [..]):
- Consolidación: [completa/en curso/retrasada], [callo óseo ..]
- Implantes: [en posición, sin migración ni rotura]
- [Línea de osteotomía / foco de fractura: ..]
- Artrosis: [evolución]

Conclusión: [..]`,
    treatment: `- Retorno progresivo a la actividad durante [4-6] semanas: [correa larga y luego carrera libre]
- [Fisioterapia / hidroterapia]
- [Control adicional si fuera necesario: ..]`,
  },
];

module.exports = { ORTHO_TEMPLATES };
