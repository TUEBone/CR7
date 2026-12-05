package de.tuebone.cr7tv;

import android.app.*;
import android.os.Bundle;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import android.net.Uri;
import java.io.*;
import java.util.*;
import javax.net.ssl.HttpsURLConnection;

public class GameActivity extends Activity {
    static final String GAME = "https://tuebone.github.io/CR7/";
    WebView web;
    FrameLayout frame;
    ImageView splash;
    final List<Integer> pads = new ArrayList<>();
    final Map<Integer,Integer> axes = new HashMap<>();

    void fullscreen() { getWindow().getDecorView().setSystemUiVisibility(5894); }
    @Override public void onWindowFocusChanged(boolean focus) { super.onWindowFocusChanged(focus); if(focus) fullscreen(); }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        fullscreen();
        frame = new FrameLayout(this);
        web = new WebView(this);
        frame.addView(web);
        splash = new ImageView(this);
        splash.setBackgroundColor(0xff081a24);
        splash.setImageResource(getResources().getIdentifier("banner","drawable",getPackageName()));
        splash.setScaleType(ImageView.ScaleType.FIT_CENTER);
        frame.addView(splash);
        setContentView(frame);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setMediaPlaybackRequiresUserGesture(false);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w,String url) { return !url.startsWith(GAME); }
            @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest request) {
                Uri uri=request.getUrl();
                if(!"https".equals(uri.getScheme()) || !"tuebone.github.io".equals(uri.getHost()) || !"/CR7/js/game.js".equals(uri.getPath())) return null;
                try {
                    HttpsURLConnection c=(HttpsURLConnection)new java.net.URL(uri.toString()).openConnection();
                    c.setConnectTimeout(15000); c.setReadTimeout(30000);
                    InputStream remote=c.getInputStream();
                    InputStream tv=getAssets().open("controls.js");
                    return new WebResourceResponse("application/javascript","UTF-8",new SequenceInputStream(remote,tv));
                } catch(IOException e) { return new WebResourceResponse("application/javascript","UTF-8",new ByteArrayInputStream(new byte[0])); }
            }
            @Override public void onPageFinished(WebView w,String url) {
                waitForGame(60);
            }
        });
        web.loadUrl(GAME);
    }
    void waitForGame(int attempts) {
        if(isFinishing() || isDestroyed())return;
        web.evaluateJavascript("typeof window.cr7TV === 'function'",value->{
            if("true".equals(value)) { splash.setVisibility(View.GONE); return; }
            if(attempts>0){web.postDelayed(()->waitForGame(attempts-1),500);return;}
            if(!isFinishing()) new AlertDialog.Builder(this)
                .setMessage("Spiel konnte nicht starten. Internetverbindung und Fire-TV-Systemupdate prüfen.")
                .setPositiveButton("Neu laden",(d,i)->web.loadUrl(GAME))
                .setNegativeButton("Beenden",(d,i)->finish()).show();
        });
    }
    boolean pad(InputDevice d) { return d!=null && (d.supportsSource(InputDevice.SOURCE_GAMEPAD)||d.supportsSource(InputDevice.SOURCE_JOYSTICK)); }
    int player(InputDevice d) {
        if(!pad(d)) return 0;
        for(int i=0;i<pads.size();i++) if(InputDevice.getDevice(pads.get(i))==null) pads.set(i,-1);
        int id=d.getId(), slot=pads.indexOf(id);
        if(slot<0){slot=pads.indexOf(-1); if(slot<0){slot=pads.size();pads.add(id);}else pads.set(slot,id);}
        return slot+1;
    }
    void send(String key,boolean down,int p,boolean repeat) {
        web.evaluateJavascript("window.cr7TV && window.cr7TV('"+key+"',"+down+","+p+","+repeat+")",null);
    }
    String key(int k) {
        switch(k){
        case KeyEvent.KEYCODE_DPAD_LEFT:return "Left"; case KeyEvent.KEYCODE_DPAD_RIGHT:return "Right";
        case KeyEvent.KEYCODE_DPAD_UP:return "Up"; case KeyEvent.KEYCODE_DPAD_DOWN:return "Down";
        case KeyEvent.KEYCODE_DPAD_CENTER:case KeyEvent.KEYCODE_BUTTON_A:case KeyEvent.KEYCODE_ENTER:return "OK";
        case KeyEvent.KEYCODE_BACK:case KeyEvent.KEYCODE_BUTTON_B:return "Back"; default:return null;}
    }
    @Override public boolean dispatchKeyEvent(KeyEvent e){
        String k=key(e.getKeyCode());
        if(k==null || web==null)return super.dispatchKeyEvent(e);
        if(e.getAction()==KeyEvent.ACTION_DOWN || e.getAction()==KeyEvent.ACTION_UP){
            if(k.equals("Back") && e.getAction()==KeyEvent.ACTION_DOWN && e.getRepeatCount()==0)
                web.evaluateJavascript("window.cr7TV && window.cr7TV('Back',true,0,false)",v->{if(!"true".equals(v))finish();});
            else if(!k.equals("Back"))send(k,e.getAction()==KeyEvent.ACTION_DOWN,player(e.getDevice()),e.getRepeatCount()>0);
        }
        return true;
    }
    @Override public boolean onGenericMotionEvent(MotionEvent e){
        if(!pad(e.getDevice()))return super.onGenericMotionEvent(e);
        float x=e.getAxisValue(MotionEvent.AXIS_HAT_X),y=e.getAxisValue(MotionEvent.AXIS_HAT_Y);
        if(x==0 && y==0){x=e.getAxisValue(MotionEvent.AXIS_X);y=e.getAxisValue(MotionEvent.AXIS_Y);}
        int dir=Math.max(Math.abs(x),Math.abs(y))<.5?0:Math.abs(x)>Math.abs(y)?(x<0?1:2):(y<0?3:4);
        int p=player(e.getDevice()),old=axes.containsKey(p)?axes.get(p):0;
        String[] names={"","Left","Right","Up","Down"};
        if(old!=dir){if(old!=0)send(names[old],false,p,false);if(dir!=0)send(names[dir],true,p,false);axes.put(p,dir);}
        return true;
    }
    @Override protected void onPause(){super.onPause();web.onPause();}
    @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();}
}
