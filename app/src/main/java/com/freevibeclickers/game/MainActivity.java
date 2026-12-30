package com.freevibeclickers.game;

import android.app.Activity;
import android.content.res.Configuration;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.IOException;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    // Put the entire module graph under the APK version. A query parameter
    // on index.html alone would leave relative imports at their old URLs.
    // Keep the origin stable so WebView retains localStorage across updates.
    private static final String ASSET_ROOT = "/apk-" + BuildConfig.VERSION_CODE;
    private WebView game;
    private WinterBilling billing;

    private void setWindowTheme(boolean dark) {
        int color = dark ? 0xff101321 : 0xfff7f6f1;
        getWindow().setStatusBarColor(color);
        getWindow().setNavigationBarColor(color);
        int flags = View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION;
        if (!dark) flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        getWindow().getDecorView().setSystemUiVisibility(flags);
        game.setBackgroundColor(color);
    }

    private final class AppTheme {
        @JavascriptInterface
        public boolean isSystemDark() {
            return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
                    == Configuration.UI_MODE_NIGHT_YES;
        }

        @JavascriptInterface
        public void apply(boolean dark) {
            runOnUiThread(() -> {
                if (isDestroyed()) return;
                setWindowTheme(dark);
                // Cache the last background for the next launch, before JS reads settings.
                getPreferences(MODE_PRIVATE).edit().putBoolean("darkBackground", dark).apply();
            });
        }
    }

    @Override
    public void onConfigurationChanged(Configuration config) {
        super.onConfigurationChanged(config);
        game.evaluateJavascript("window.dispatchEvent(new Event('systemthemechange'))", null);
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        game = new WebView(this);
        AppTheme theme = new AppTheme();
        setWindowTheme(getPreferences(MODE_PRIVATE).getBoolean("darkBackground", theme.isSystemDark()));
        game.addJavascriptInterface(theme, "AppTheme");
        game.getSettings().setJavaScriptEnabled(true);
        game.getSettings().setDomStorageEnabled(true);
        game.getSettings().setMediaPlaybackRequiresUserGesture(false);
        game.getSettings().setAllowFileAccess(false);
        game.getSettings().setAllowContentAccess(false);
        game.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (!"https".equals(request.getUrl().getScheme()) || !HOST.equals(request.getUrl().getHost())) {
                    return new WebResourceResponse("text/plain", "UTF-8", null);
                }

                final String urlPath = request.getUrl().getPath();
                if (urlPath == null || !urlPath.startsWith(ASSET_ROOT + "/")) {
                    return new WebResourceResponse("text/plain", "UTF-8", null);
                }
                final String path = urlPath.substring(ASSET_ROOT.length());
                final String mimeType;
                switch (path) {
                    case "/index.html": mimeType = "text/html"; break;
                    case "/freevibe-pop.woff2": mimeType = "font/woff2"; break;
                    case "/cover.webp":
                    case "/studio.webp":
                    case "/games/shop/products.webp":
                    case "/games/shop/groceries.webp":
                    case "/games/shop/market-goods.webp":
                    case "/games/bastion/cover.webp":
                    case "/games/bastion/scenes/forest.webp":
                    case "/games/bastion/scenes/forest-tall.webp":
                    case "/games/bastion/scenes/mountain.webp":
                    case "/games/bastion/scenes/mountain-tall.webp":
                    case "/games/bastion/scenes/harbor.webp":
                    case "/games/bastion/scenes/harbor-tall.webp":
                    case "/games/bastion/scenes/desert.webp":
                    case "/games/bastion/scenes/desert-tall.webp":
                    case "/games/bastion/scenes/frost.webp":
                    case "/games/bastion/scenes/frost-tall.webp":
                    case "/games/bastion/scenes/royal.webp":
                    case "/games/bastion/scenes/royal-tall.webp":
                    case "/games/bastion/scenes/volcano.webp":
                    case "/games/bastion/scenes/volcano-tall.webp":
                    case "/games/bastion/scenes/astral.webp":
                    case "/games/bastion/scenes/astral-tall.webp":
                    case "/games/bastion/terrain.webp":
                    case "/games/bastion/machines.webp":
                    case "/games/bastion/medals.webp":
                    case "/games/bastion/magic.webp":
                    case "/games/bastion/guardians.webp":
                    case "/games/bastion/scenes/temple.webp":
                    case "/games/bastion/scenes/machine.webp":
                    case "/games/bastion/scenes/roots.webp":
                    case "/games/bastion/scenes/sky.webp":
                    case "/games/bastion/sprites.webp":
                    case "/games/ember/cover.webp":
                    case "/games/ember/actors.webp":
                    case "/games/ember/vanguard.webp":
                    case "/games/ember/sentinels.webp":
                    case "/games/ember/landmarks.webp":
                    case "/games/ember/foes.webp":
                    case "/games/ember/night.webp":
                    case "/games/ember/moor.webp":
                    case "/games/ember/relics.webp":
                    case "/games/ember/finds.webp":
                    case "/games/ember/wardens.webp":
                    case "/games/ember/runes.webp":
                    case "/games/ember/sniper.webp":
                    case "/games/ember/skills.webp":
                    case "/games/ember/arsenal.webp":
                    case "/games/ember/wild.webp":
                    case "/games/ember/bestiary.webp":
                    case "/games/ember/inferno.webp":
                    case "/games/ember/arcana.webp":
                    case "/games/ember/bloom.webp":
                    case "/games/ember/currents.webp":
                    case "/games/ember/missiles.webp":
                    case "/games/ember/impacts.webp":
                    case "/games/ember/states.webp":
                    case "/games/ember/summons.webp":
                    case "/games/ember/rays.webp":
                    case "/games/ember/weapons.webp":
                    case "/games/ember/trails.webp":
                    case "/games/mosaic/cover.webp":
                    case "/games/aurora/cover.webp":
                    case "/games/aurora/valley.webp":
                    case "/games/aurora/village.webp":
                    case "/games/nectar/cover.webp":
                    case "/games/nectar/garden.webp":
                    case "/games/jigsaw/cover.webp":
                    case "/games/jigsaw/woodland.webp":
                    case "/games/jigsaw/voyage.webp":
                    case "/games/jigsaw/wonders.webp":
                    case "/games/jigsaw/roam.webp":
                    case "/games/jigsaw/wonderland.webp":
                    case "/games/jigsaw/seasons.webp":
                    case "/games/jigsaw/explorers.webp":
                    case "/games/jigsaw/meadow.webp":
                    case "/games/jigsaw/vector-thumbs.webp":
                    case "/games/skyfleet/cover.webp":
                    case "/games/skyfleet/actors.webp":
                    case "/games/skyfleet/bridge.webp":
                    case "/games/skyfleet/gear.webp":
                    case "/games/skyfleet/siege.webp":
                    case "/games/grove/cover.webp":
                    case "/games/grove/ground.webp":
                    case "/games/grove/pieces.webp":
                    case "/games/orbit/cover.webp":
                    case "/games/orbit/fleet.webp":
                    case "/games/orbit/fx.webp":
                    case "/games/orbit/pieces.webp":
                    case "/games/orbit/sky.webp":
                    case "/games/reef/backs.webp":
                    case "/games/reef/cover.webp":
                    case "/games/reef/lagoon.webp":
                    case "/games/reef/specimens.webp":
                    case "/tycoon/cast.webp":
                    case "/winter/banner.webp":
                    case "/winter/gifts.webp":
                    case "/winter/fair.webp":
                    case "/tycoon/poses.webp":
                    case "/tycoon/backdrops.webp":
                    case "/tycoon/city.webp":
                    case "/tycoon/rooms.webp":
                    case "/tycoon/props.webp":
                    case "/snow.webp":
                    case "/market-night.webp":
                    case "/bridge-night.webp":
                    case "/hill-night.webp":
                    case "/rink-night.webp":
                    case "/santa-night.webp":
                    case "/market.webp":
                    case "/santa.webp":
                    case "/hill.webp":
                    case "/rink.webp":
                    case "/bridge.webp":
                    case "/guide.webp": mimeType = "image/webp"; break;
                    case "/audio/bgm-1.mp3":
                    case "/audio/bgm-2.mp3":
                    case "/audio/bgm-3.mp3":
                    case "/audio/bgm-ember-1.mp3":
                    case "/audio/bgm-ember-2.mp3":
                    case "/audio/bgm-ember-3.mp3":
                    case "/audio/bgm-siege-1.mp3":
                    case "/audio/bgm-siege-2.mp3":
                    case "/audio/bgm-arcade-1.mp3":
                    case "/audio/bgm-arcade-2.mp3":
                    case "/audio/shelf-place.mp3":
                    case "/audio/victory.mp3":
                    case "/audio/loss.mp3": mimeType = "audio/mpeg"; break;
                    case "/audio/sfx-klondike.ogg":
                    case "/audio/sfx-spider.ogg":
                    case "/audio/sfx-freecell.ogg":
                    case "/audio/sfx-reef.ogg":
                    case "/audio/sfx-nectar.ogg":
                    case "/audio/sfx-grove.ogg":
                    case "/audio/sfx-orbit.ogg":
                    case "/audio/sfx-starpaws.ogg":
                    case "/audio/sfx-ember.ogg":
                    case "/audio/sfx-skyfleet.ogg":
                    case "/audio/sfx-jigsaw.ogg": mimeType = "audio/ogg"; break;
                    case "/tycoon/studio.css":
                    case "/winter/pass.css":
                    case "/games/ember/style.css":
                    case "/games/mosaic/style.css":
                    case "/games/aurora/style.css":
                    case "/games/aurora/village.css":
                    case "/games/nectar/style.css":
                    case "/games/prism/style.css":
                    case "/games/tide/style.css":
                    case "/games/jigsaw/style.css":
                    case "/games/skyfleet/style.css":
                    case "/theme.css":
                    case "/style.css": mimeType = "text/css"; break;
                    case "/tycoon/art.js":
                    case "/winter/model.js":
                    case "/winter/catalog.js":
                    case "/winter/pass.js":
                    case "/winter/icons.js":
                    case "/winter/billing.js":
                    case "/shared/typewriter.js":
                    case "/tycoon/catalog.js":
                    case "/tycoon/company.js":
                    case "/tycoon/inventory.js":
                    case "/tycoon/room.js":
                    case "/tycoon/markup.js":
                    case "/tycoon/model.js":
                    case "/tycoon/panels.js":
                    case "/tycoon/session.js":
                    case "/tycoon/story.js":
                    case "/app.js":
                    case "/shared/audio.js":
                    case "/shared/game-sounds.js":
                    case "/games/shop/art.js":
                    case "/games/shop/locales.js":
                    case "/games/shop/model.js":
                    case "/games/shop/view.js":
                    case "/games/shop/session.js":
                    case "/shared/scene.js":
                    case "/shared/canvas-session.js":
                    case "/shared/card-motion.js":
                    case "/games/ember/art.js":
                    case "/games/ember/catalog.js":
                    case "/games/ember/effects.js":
                    case "/games/ember/fusion.js":
                    case "/games/ember/markup.js":
                    case "/games/ember/model.js":
                    case "/games/ember/horde.js":
                    case "/games/ember/heroes.js":
                    case "/games/ember/outcrops.js":
                    case "/games/ember/terrain.js":
                    case "/games/ember/landscape.js":
                    case "/games/ember/roster.js":
                    case "/games/ember/powers.js":
                    case "/games/ember/ranged.js":
                    case "/games/ember/relics.js":
                    case "/games/ember/relic-loot.js":
                    case "/games/ember/session.js":
                    case "/games/ember/sprites.js":
                    case "/games/mosaic/art.js":
                    case "/games/mosaic/boards.js":
                    case "/games/mosaic/catalog.js":
                    case "/games/mosaic/critters.js":
                    case "/games/mosaic/model.js":
                    case "/games/mosaic/nature.js":
                    case "/games/mosaic/patterns.js":
                    case "/games/mosaic/session.js":
                    case "/games/mosaic/toys.js":
                    case "/games/mosaic/view.js":
                    case "/games/aurora/art.js":
                    case "/games/aurora/catalog.js":
                    case "/games/aurora/guide.js":
                    case "/games/aurora/model.js":
                    case "/games/aurora/renderer.js":
                    case "/games/aurora/session.js":
                    case "/games/aurora/view.js":
                    case "/games/aurora/village.js":
                    case "/games/nectar/art.js":
                    case "/games/nectar/catalog.js":
                    case "/games/nectar/liquid.js":
                    case "/games/nectar/model.js":
                    case "/games/nectar/session.js":
                    case "/games/nectar/view.js":
                    case "/games/skyfleet/art.js":
                    case "/games/skyfleet/bridge.js":
                    case "/games/skyfleet/catalog.js":
                    case "/games/skyfleet/guide.js":
                    case "/games/skyfleet/model.js":
                    case "/games/skyfleet/session.js":
                    case "/games/skyfleet/view.js":
                    case "/games/starpaws/art.js":
                    case "/games/starpaws/catalog.js":
                    case "/games/starpaws/model.js":
                    case "/games/starpaws/sectors.js":
                    case "/games/starpaws/session.js":
                    case "/games/starpaws/markup.js":
                    case "/games/starpaws/view.js":
                    case "/games/reef/art.js":
                    case "/games/reef/catalog.js":
                    case "/games/reef/model.js":
                    case "/games/reef/session.js":
                    case "/games/grove/art.js":
                    case "/games/grove/catalog.js":
                    case "/games/grove/model.js":
                    case "/games/grove/session.js":
                    case "/games/orbit/art.js":
                    case "/games/orbit/catalog.js":
                    case "/games/orbit/formations.js":
                    case "/games/orbit/guide.js":
                    case "/games/orbit/model.js":
                    case "/games/orbit/session.js":
                    case "/games/prism/catalog.js":
                    case "/games/prism/guide.js":
                    case "/games/prism/model.js":
                    case "/games/prism/renderer.js":
                    case "/games/prism/session.js":
                    case "/games/prism/sky.js":
                    case "/games/tide/art.js":
                    case "/games/tide/battle.js":
                    case "/games/tide/catalog.js":
                    case "/games/tide/guide.js":
                    case "/games/tide/model.js":
                    case "/games/tide/session.js":
                    case "/games/tide/view.js":
                    case "/games/solitaire/art.js":
                    case "/games/solitaire/catalog.js":
                    case "/games/solitaire/deals.js":
                    case "/games/solitaire/model.js":
                    case "/games/solitaire/motion.js":
                    case "/games/solitaire/session.js":
                    case "/games/solitaire/view.js":
                    case "/games/sudoku/art.js":
                    case "/games/sudoku/locales.js":
                    case "/games/sudoku/model.js":
                    case "/games/sudoku/view.js":
                    case "/games/sudoku/session.js":
                    case "/games/jigsaw/art.js":
                    case "/games/jigsaw/animals.js":
                    case "/games/jigsaw/illustration.js":
                    case "/games/jigsaw/ocean.js":
                    case "/games/jigsaw/painting.js":
                    case "/games/jigsaw/places.js":
                    case "/games/jigsaw/scenery.js":
                    case "/games/jigsaw/storybook.js":
                    case "/games/jigsaw/vector.js":
                    case "/games/jigsaw/camera.js":
                    case "/games/jigsaw/glass.js":
                    case "/games/jigsaw/renderer.js":
                    case "/games/jigsaw/catalog.js":
                    case "/games/jigsaw/locales.js":
                    case "/games/jigsaw/model.js":
                    case "/games/jigsaw/session.js":
                    case "/games/jigsaw/view.js":
                    case "/games/bastion/art.js":
                    case "/games/bastion/locales.js":
                    case "/games/bastion/adventure.js":
                    case "/games/bastion/effects.js":
                    case "/games/bastion/model.js":
                    case "/games/bastion/view.js":
                    case "/games/bastion/session.js":
                    case "/shared/storage.js":
                    case "/shared/profile.js":
                    case "/shared/catalog.js":
                    case "/games/arrow-cube/locales.js":
                    case "/games/arrow-cube/markup.js":
                    case "/shared/platform.js":
                    case "/shared/locale.js":
                    case "/shared/registry.js":
                    case "/shared/countdown.js":
                    case "/shared/record-run.js":
                    case "/shared/pause.js":
                    case "/shared/dialogs.js":
                    case "/shared/level-tasks.js":
                    case "/shared/preferences.js":
                    case "/shared/game-markup.js":
                    case "/shared/game-icons.js":
                    case "/shared/control-guide.js":
                    case "/shared/campaign.js":
                    case "/shared/gestures.js":
                    case "/shared/game-shell.js":
                    case "/shared/level-map.js":
                    case "/games/arrow-cube/stars.js":
                    case "/shared/campaign-stars.js":
                    case "/shared/victory.js":
                    case "/cube-session.js":
                    case "/cube.js":
                    case "/random.js":
                    case "/model.js": mimeType = "text/javascript"; break;
                    default: return new WebResourceResponse("text/plain", "UTF-8", null);
                }
                try {
                    return new WebResourceResponse(mimeType, mimeType.startsWith("text/") ? "UTF-8" : null,
                            getAssets().open(path.substring(1)));
                } catch (IOException exception) {
                    return new WebResourceResponse("text/plain", "UTF-8", null);
                }
            }
        });
        billing = new WinterBilling(this, game);
        game.addJavascriptInterface(billing, "WinterBilling");
        setContentView(game);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleGameBack);
        }
        game.loadUrl("https://" + HOST + ASSET_ROOT + "/index.html?lang=" + android.net.Uri.encode(getResources().getConfiguration().getLocales().toLanguageTags()));
    }

    @Override
    public void onBackPressed() {
        handleGameBack();
    }

    private void handleGameBack() {
        game.evaluateJavascript("typeof window.handleGameBack === 'function' && window.handleGameBack()", handled -> {
            if (!"true".equals(handled) && !isFinishing() && !isDestroyed()) {
                super.onBackPressed();
            }
        });
    }

    @Override
    protected void onPause() {
        game.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        game.onResume();
        billing.refresh();
    }

    @Override
    protected void onDestroy() {
        billing.close();
        game.removeJavascriptInterface("AppTheme");
        game.removeJavascriptInterface("WinterBilling");
        setContentView(new android.widget.FrameLayout(this));
        game.destroy();
        super.onDestroy();
    }
}
