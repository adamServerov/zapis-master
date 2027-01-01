package app.okoshko;

import android.content.Intent;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle saved) {
        registerPlugin(SharedPlugin.class);
        if (saved == null) keep(getIntent());
        super.onCreate(saved);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        keep(intent);
        super.onNewIntent(intent);
    }

    private static void keep(Intent i) {
        if (i == null || i.getAction() == null) return;
        CharSequence t = null;
        if (Intent.ACTION_SEND.equals(i.getAction())) t = i.getCharSequenceExtra(Intent.EXTRA_TEXT);
        else if (Intent.ACTION_PROCESS_TEXT.equals(i.getAction())) t = i.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT);
        if (t != null) SharedPlugin.text = t.length() > 2000 ? t.subSequence(0, 2000).toString() : t.toString();
    }
}
