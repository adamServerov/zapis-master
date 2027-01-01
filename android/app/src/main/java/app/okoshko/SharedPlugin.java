package app.okoshko;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Hands the page the text that was shared to the app. Each text is given once. */
@CapacitorPlugin(name = "Shared")
public class SharedPlugin extends Plugin {
    static volatile String text = "";

    @PluginMethod
    public void take(PluginCall call) {
        JSObject r = new JSObject();
        r.put("text", text);
        text = "";
        call.resolve(r);
    }
}
