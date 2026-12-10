package com.riftstack.game;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.google.android.gms.games.PlayGamesSdk;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(PlayGamesPlugin.class);
        super.onCreate(savedInstanceState);
        // Play 게임즈: 앱 시작 시 자동 로그인 시도 (이전에 로그인한 사용자는 창 없이 연결)
        PlayGamesSdk.initialize(this);
    }
}
