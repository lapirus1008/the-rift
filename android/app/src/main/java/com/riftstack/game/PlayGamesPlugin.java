package com.riftstack.game;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.games.GamesSignInClient;
import com.google.android.gms.games.PlayGames;
import com.google.android.gms.games.SnapshotsClient;
import com.google.android.gms.games.snapshot.Snapshot;
import com.google.android.gms.games.snapshot.SnapshotMetadataChange;
import com.google.android.gms.tasks.Task;

import java.nio.charset.StandardCharsets;

/**
 * Google Play 게임즈 로그인 + 저장된 게임(클라우드 저장).
 * 저장 슬롯은 하나(riftstack_main)만 쓴다. 내용은 서명된 세이브 문자열(JS 쪽에서 검증).
 */
@CapacitorPlugin(name = "PlayGames")
public class PlayGamesPlugin extends Plugin {
    private static final String SLOT = "riftstack_main";
    /** 세이브가 비정상적으로 커지면 거절 (정상은 수 KB) */
    private static final int MAX_BYTES = 512 * 1024;

    private interface SnapshotCallback {
        void onOpened(SnapshotsClient client, Snapshot snapshot);
        void onError(String message);
    }

    @PluginMethod
    public void status(PluginCall call) {
        GamesSignInClient c = PlayGames.getGamesSignInClient(getActivity());
        c.isAuthenticated().addOnCompleteListener(t -> {
            boolean ok = t.isSuccessful() && t.getResult() != null && t.getResult().isAuthenticated();
            resolveWithPlayer(call, ok);
        });
    }

    @PluginMethod
    public void signIn(PluginCall call) {
        GamesSignInClient c = PlayGames.getGamesSignInClient(getActivity());
        c.signIn().addOnCompleteListener(t -> {
            boolean ok = t.isSuccessful() && t.getResult() != null && t.getResult().isAuthenticated();
            resolveWithPlayer(call, ok);
        });
    }

    private void resolveWithPlayer(PluginCall call, boolean signedIn) {
        JSObject r = new JSObject();
        r.put("signedIn", signedIn);
        if (!signedIn) {
            call.resolve(r);
            return;
        }
        PlayGames.getPlayersClient(getActivity()).getCurrentPlayer().addOnCompleteListener(t -> {
            if (t.isSuccessful() && t.getResult() != null) r.put("player", t.getResult().getDisplayName());
            call.resolve(r);
        });
    }

    @PluginMethod
    public void save(PluginCall call) {
        String data = call.getString("data");
        String desc = call.getString("description", "Rift Stack");
        if (data == null || data.isEmpty()) {
            call.reject("empty");
            return;
        }
        byte[] bytes = data.getBytes(StandardCharsets.UTF_8);
        if (bytes.length > MAX_BYTES) {
            call.reject("too large");
            return;
        }
        open(true, new SnapshotCallback() {
            @Override
            public void onOpened(SnapshotsClient client, Snapshot snapshot) {
                snapshot.getSnapshotContents().writeBytes(bytes);
                SnapshotMetadataChange change = new SnapshotMetadataChange.Builder().setDescription(desc).build();
                client.commitAndClose(snapshot, change).addOnCompleteListener(t -> {
                    if (!t.isSuccessful()) {
                        call.reject(msg(t, "commit failed"));
                        return;
                    }
                    JSObject r = new JSObject();
                    r.put("when", t.getResult() != null ? t.getResult().getLastModifiedTimestamp() : 0);
                    call.resolve(r);
                });
            }

            @Override
            public void onError(String message) {
                call.reject(message);
            }
        });
    }

    @PluginMethod
    public void load(PluginCall call) {
        open(true, new SnapshotCallback() {
            @Override
            public void onOpened(SnapshotsClient client, Snapshot snapshot) {
                JSObject r = new JSObject();
                try {
                    byte[] bytes = snapshot.getSnapshotContents().readFully();
                    if (bytes != null && bytes.length > 0 && bytes.length <= MAX_BYTES) {
                        r.put("data", new String(bytes, StandardCharsets.UTF_8));
                        r.put("when", snapshot.getMetadata().getLastModifiedTimestamp());
                    }
                } catch (Exception e) {
                    client.discardAndClose(snapshot);
                    call.reject("read failed");
                    return;
                }
                client.discardAndClose(snapshot);
                call.resolve(r);
            }

            @Override
            public void onError(String message) {
                call.reject(message);
            }
        });
    }

    /** 슬롯을 연다. 충돌(두 기기에서 동시에 저장)이 나면 가장 최근 것으로 한 번 정리하고 다시 연다 */
    private void open(boolean retry, SnapshotCallback cb) {
        SnapshotsClient client = PlayGames.getSnapshotsClient(getActivity());
        client.open(SLOT, true, SnapshotsClient.RESOLUTION_POLICY_MOST_RECENTLY_MODIFIED).addOnCompleteListener(t -> {
            if (!t.isSuccessful() || t.getResult() == null) {
                cb.onError(msg(t, "open failed"));
                return;
            }
            SnapshotsClient.DataOrConflict<Snapshot> res = t.getResult();
            if (!res.isConflict()) {
                cb.onOpened(client, res.getData());
                return;
            }
            SnapshotsClient.SnapshotConflict conflict = res.getConflict();
            if (!retry || conflict == null) {
                cb.onError("conflict");
                return;
            }
            client.resolveConflict(conflict.getConflictId(), conflict.getSnapshot()).addOnCompleteListener(rt -> open(false, cb));
        });
    }

    private static String msg(Task<?> t, String fallback) {
        Exception e = t.getException();
        return e != null && e.getMessage() != null ? e.getMessage() : fallback;
    }
}
