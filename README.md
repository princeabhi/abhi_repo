# Renewly

Discover, track and analyse your subscription spending: local-first, private, multi-currency
(SAR · AED · INR · QAR · KWD · BHD · OMR · USD · EUR · GBP and every other ISO 4217 currency).

React Native + Expo (SDK 58). Runs as an EAS development build, not Expo Go.

```bash
npm install
npm test && npm run typecheck && npm run lint
npx eas-cli@latest build --profile development --platform android   # or ios
npx expo start --dev-client
```

See [CLAUDE.md](./CLAUDE.md) for architecture, conventions and the phase log.
