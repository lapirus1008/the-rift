import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  // ⚠️ 플레이스토어에 한 번 올리면 바꿀 수 없음. 출시 전에 본인 도메인/이름으로 확정할 것
  appId: 'com.riftstack.game',
  appName: 'Rift Stack',
  webDir: 'dist',
  android: { backgroundColor: '#140f22' },
};

export default config;
