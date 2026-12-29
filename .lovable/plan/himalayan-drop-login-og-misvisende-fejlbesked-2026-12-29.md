# Himalayan Drop: login og misvisende fejlbesked

## Hvad er der gået galt

- **Kontoen er i orden.** Himalayan Drop er aktiv (Professional), og Waqars login er oprettet og knyttet til virksomheden. Han har bare aldrig fået valgt en adgangskode.
- **Linket er udløbet.** Links til postkassen gælder i 24 timer. Han har fået tre: 16. december og to den 21. december. Det sidste udløb 22. december kl. 09:46.
- **Fejlbeskeden er forkert.** Jeg åbnede hans seneste link på post.flexum.dk. Systemet svarer "udløbet", men siden viser "Der opstod en teknisk fejl. Linket er stadig gyldigt, så prøv igen." Derfor prøver han igen og igen i stedet for at bede om et nyt link.
- **Fejlen rammer alle med et udløbet, brugt eller ugyldigt link.** Omkring 80 aktive lejere har aldrig logget ind og har kun udløbne links. De vil se samme besked, hvis de bruger dem.

## Brevet fra Digitaliseringsstyrelsen (nr. 4409)

Brevet kan ikke scannes nu: det er registreret som sendt med DAO 21. december kl. 09:46 uden trackingnummer. Leveringsadressen på kontoen er Waqar Ahmed khan, c/o W. Khan, Vangehusvej 1C, 3th, 2100 Østerbro.

## Hvad jeg vil gøre

1. **Rette fejlbeskeden**, så udløbne, brugte og ugyldige links viser "Linket er udløbet" med knappen "Anmod om nyt link".
2. **Lade knappen åbne feltet til nyt link direkte.** I dag lander man på den almindelige loginside og skal selv finde "Glemt adgangskode".
3. **Rette teksten ved rigtige tekniske fejl**, så den ikke lover, at linket er gyldigt, og vises på dansk eller engelsk efter brugerens sprog.
4. **Sende Waqar ét nyt link** til [waqarahmedkhan2727@gmail.com](mailto:waqarahmedkhan2727@gmail.com). Det gælder i 24 timer. Mailen får emnet "Nulstil din adgangskode".

Punkt 1-3 virker først på post.flexum.dk, når du har udgivet ændringen. Punkt 4 virker uafhængigt af det.

## Det skal I selv gøre

- **Medlemsportalen:** linket med 72 timers gyldighed kommer ikke fra den digitale postkasse. Det skal sendes fra medlemsportalen.
- **Svare Waqar.** Forslag, som sendes efter punkt 4:

> Hej Waqar
>
> Dit link til den digitale postkasse var udløbet, og siden viste desværre en forkert fejlbesked. Det beklager vi. Du har nu fået en ny mail med emnet "Nulstil din adgangskode". Brug linket inden for 24 timer. Udløber det, kan du få et nyt på post.flexum.dk/login under "Glemt adgangskode".
>
> Brevet fra Digitaliseringsstyrelsen (nr. 4409) blev sendt til dig med DAO den 21. december, så vi kan ikke længere scanne det. Det er sendt til: Waqar Ahmed khan, c/o W. Khan, Vangehusvej 1C, 3th, 2100 Østerbro. Giv os besked, hvis du ikke har modtaget det, eller hvis adressen er forkert.
>
> Du får et nyt link til medlemsportalen i en separat mail.

## Valgfrie idéer (ikke med i planen)

- Forlænge linkets gyldighed fra 24 timer til fx 7 dage. - JA, gør dette
- Sende nye links til de omkring 80 lejere, der aldrig har logget ind. - NEJ, gør ikke dette.

## Tekniske detaljer

- Årsag: `consume-onboarding-token` returnerer 410/404 med `token_expired`, `token_used` eller `invalid_token`. `supabase.functions.invoke` giver `data: null` ved svar uden for 2xx, så kontrollen af `data?.error` i `SetPasswordPage.tsx` rammer aldrig. Koden falder igennem til `technicalError`.
- Rettelse: læs fejlkoden fra `error.context` (Response) i `SetPasswordPage.tsx`. Bevar `technicalError` for 5xx- og netværksfejl.
- `Login.tsx`: åbn nulstillingsformularen ud fra en URL-parameter, som knappen sender med.
- Nye tekster i `da.json` og `en.json`.
- Test: et 410-svar viser "udløbet"; et 500-svar viser teknisk fejl. Kontrollér også det udløbne link i browseren.
- Nyt link sendes ved ét kald til den eksisterende `request-password-reset`; bekræft i `email_send_log`.
- Ingen databaseændringer og ingen ændringer i edge functions.