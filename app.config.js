import 'dotenv/config';

export default {
  expo: {
    name: "tracking-fish-ai",
    slug: "tracking-fish-ai",
    version: "1.1.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "light",
    splash: {
      image: "./assets/splash-icon.png",
      resizeMode: "contain",
      backgroundColor: "#2F5BA8"
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.trackingfish.app",
      buildNumber: "9",
      config: {
        usesNonExemptEncryption: false
      },
      infoPlist: {
        NSLocationWhenInUseUsageDescription: "แอปต้องการเข้าถึงตำแหน่งเพื่อแสดงแผนที่และบันทึกพิกัดการจับปลา เพื่อใช้ในการวิจัยและอนุรักษ์ทรัพยากรประมงแม่น้ำโขง",
        NSCameraUsageDescription: "แอปต้องการเข้าถึงกล้องเพื่อถ่ายรูปปลาที่จับได้ รูปภาพจะถูกบันทึกพร้อมกับข้อมูลการจับปลา เช่น ชนิดปลา น้ำหนัก และความยาว เพื่อใช้ในการบันทึกและวิเคราะห์ข้อมูลทางวิทยาศาสตร์",
        NSPhotoLibraryUsageDescription: "แอปต้องการเข้าถึงคลังรูปภาพเพื่อให้คุณสามารถเลือกรูปปลาที่จับได้จากคลังรูปภาพของคุณ รูปภาพจะถูกแนบกับบันทึกการจับปลาเพื่อการอ้างอิงและวิเคราะห์ข้อมูล",
        NSPhotoLibraryAddUsageDescription: "แอปต้องการบันทึกรูปภาพปลาลงในคลังรูปภาพของคุณ เพื่อให้คุณสามารถเก็บรูปภาพไว้ใช้ภายหลังได้"
      }
    },
    android: {
      package: "com.trackingfish.app",
      versionCode: 23,
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#2F5BA8"
      },
      edgeToEdgeEnabled: true,
      permissions: [
        "ACCESS_FINE_LOCATION",
        "ACCESS_COARSE_LOCATION",
        "READ_EXTERNAL_STORAGE",
        "WRITE_EXTERNAL_STORAGE",
        "READ_MEDIA_IMAGES"
      ],
      config: {
        googleMaps: {
          apiKey: process.env.GOOGLE_MAPS_API_KEY || "YOUR_GOOGLE_MAPS_API_KEY_HERE"
        }
      }
    },
    web: {
      favicon: "./assets/favicon.png"
    },
    plugins: [
      [
        "expo-build-properties",
        {
          ios: {
            useFrameworks: "static"
          }
        }
      ]
    ],
    updates: {
      enabled: false
    },
    extra: {
      eas: {
        projectId: "0e948af1-af3e-4ff3-ab61-37614abd6402"
      },
      firebaseApiKey: process.env.FIREBASE_API_KEY,
      firebaseAuthDomain: process.env.FIREBASE_AUTH_DOMAIN,
      firebaseProjectId: process.env.FIREBASE_PROJECT_ID,
      firebaseStorageBucket: process.env.FIREBASE_STORAGE_BUCKET,
      firebaseMessagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
      firebaseAppId: process.env.FIREBASE_APP_ID,
      // เฟส 2: URL ของ fish_api (endpoint วิเคราะห์ภาพปลา) — ต้องเป็น LAN IP ของเครื่องที่รัน API
      // เช่น http://192.168.1.50:8000  (ดู IP: ipconfig getifaddr en0)  อย่าใช้ localhost บนมือถือจริง
      aiApiUrl: process.env.AI_API_URL,
      // Dashboard base URL for /api/mobile-login (PIN sign-in → Firebase custom token)
      dashboardApiUrl: process.env.DASHBOARD_API_URL || 'https://mekongfish.info'
    }
  }
};