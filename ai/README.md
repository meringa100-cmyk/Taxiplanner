# Taxi Planner — voorspellende signalen V1

Deze eerste bouwstap is bewust een **losse, read-only analysemodule**. De bestaande planner, AI-routeplanning, opslag en statusflow worden niet aangepast.

## Bestand

- `ai/voorspellende-signalen-v1.js`
- Exporteert in de browser `window.TaxiPlannerPredictiveAI.analyzeTaxiPlan(input)`.

## Invoer

```js
{
  kids: window.kids,          // bestaande kind-/ritobjecten
  maxStops: 8,                // optioneel
  nowMinutes: 7 * 60 + 45     // optioneel: huidige lokale tijd in minuten na middernacht
}
```

De module gebruikt bestaande velden: `id`, `name`, `status`, `driver`, `timeMin`, `delay`, `arrivalDeadlineMin`, `schoolTravelMinutes` of `pickupToSchoolMinutes`.

## Signalen

- Actieve rit zonder chauffeur.
- Geregistreerde vertraging.
- Geschatte aankomst na de uiterlijke schoolaankomsttijd (standaard 08:30).
- Minder dan tien minuten speling tot de schooldeadline.
- Ophaaltijd verstreken terwijl de rit nog op wachtend staat.
- Meer actieve kinderen bij één chauffeur dan de ingestelde capaciteit.
- Exact gelijke ophaaltijden bij dezelfde chauffeur.

## Veiligheidsgrenzen

- De functie wijzigt geen ritten, chauffeurs, voertuigen of statussen.
- De functie schrijft niets naar localStorage en doet geen netwerkverzoeken.
- Uitvoer is een lijst met uitlegbare signalen, geen automatische herplanning.
- Als een echte reistijd ontbreekt, gebruikt de eerste versie een voorlopige schatting van 20 minuten en vermeldt dat in het signaal.
- Dit is nog geen lerend voorspelmodel. Voorspellen van afwezigheid of verkeersdrukte vereist betrouwbare historische gegevens en/of een verkeersdatabron.
- Integreer pas in de Planner-cockpit na aparte tests met echte en demo-ritten.

## Volgende veilige stappen

1. Test de signalen met de bestaande demo-kinderen en verschillende statussen.
2. Vergelijk schoolaankomstsignalen met de bestaande deadlinecontrole.
3. Voeg pas daarna een compacte cockpitkaart toe.
4. Ontwikkel historische afwezigheids- en vertragingstrends als aparte, privacybewuste stap.
5. Laat automatische acties altijd eerst als voorstel zien en vereis bevestiging.

## Voorbeeld

```js
const result = window.TaxiPlannerPredictiveAI.analyzeTaxiPlan({
  kids,
  maxStops: 8,
  nowMinutes: 7 * 60 + 45
});
console.table(result.alerts);
```
