# HomeDayCareReports Mobile App

This directory contains the HomeDayCareReports mobile application for **iOS and Android**, built with **React Native + Expo**.

The app is developed and tested using **Expo Go**, which works on both platforms without requiring native builds.

---

## ⚡ Prerequisites

- Node.js v20+
- npm
- Expo Go app (iOS App Store / Google Play Store)

Install Expo CLI:
```bash
npm install -g expo-cli
```

📝 Configure Backend API

1.	Open `screens/DailyReport.tsx`
2.	Replace <apis_ip_address> with your backend container IP:
  ```ts
  fetch(`http://<apis_ip_address>:3000/reports/${selectedChild}?date=${reportDate}`)
  ```

🚀 Running the App (Expo Go)

iOS & Android
1.	Install Expo Go on your phone.
2.	Start the app:
```bash
npm install
npx expo start --lan
```
3.	Scan the QR code using Expo Go.
4.	The app loads instantly with live reload.