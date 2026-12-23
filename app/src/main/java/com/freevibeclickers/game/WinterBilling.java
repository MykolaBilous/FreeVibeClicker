package com.freevibeclickers.game;

import android.app.Activity;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;

import org.json.JSONObject;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import java.time.Instant;
import java.util.Collections;
import java.util.List;

/** Only status and localized price cross the bridge. Play owns the subscription. */
public final class WinterBilling {
    private static final String PRODUCT = "winter_fair_premium";
    private static final String PLAN = "winter-month";
    private static final long END = Instant.parse("2027-03-01T00:00:00Z").toEpochMilli();
    private final Activity activity;
    private final WebView view;
    private BillingClient client;
    private PublicKey key;
    private BillingFlowParams offer;
    private boolean connecting;
    private int generation;
    private volatile String snapshot = "{\"status\":\"unavailable\"}";

    WinterBilling(Activity activity, WebView view) {
        this.activity = activity;
        this.view = view;
        if (BuildConfig.PLAY_LICENSE_KEY.isEmpty()) return;
        try {
            byte[] encoded = Base64.decode(BuildConfig.PLAY_LICENSE_KEY, Base64.DEFAULT);
            key = KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(encoded));
        } catch (GeneralSecurityException | IllegalArgumentException invalid) {
            return;
        }
        client = BillingClient.newBuilder(activity)
                .setListener((result, purchases) -> refresh())
                .enableAutoServiceReconnection()
                .enablePendingPurchases(PendingPurchasesParams.newBuilder()
                        .enableOneTimeProducts().enablePrepaidPlans().build())
                .build();
    }

    @JavascriptInterface public boolean isDemo() {
        return BuildConfig.DEBUG && BuildConfig.PLAY_LICENSE_KEY.isEmpty();
    }

    @JavascriptInterface public String status() {
        return snapshot;
    }

    private static boolean ok(BillingResult result) {
        return result.getResponseCode() == BillingClient.BillingResponseCode.OK;
    }

    private void publish(String state, String price) {
        if (client == null) return;
        snapshot = "{\"status\":" + JSONObject.quote(state) + ",\"price\":" + JSONObject.quote(price) + "}";
        view.evaluateJavascript("window.dispatchEvent(new Event('winter-billing'))", null);
    }

    @JavascriptInterface public void refresh() {
        activity.runOnUiThread(() -> {
            if (client == null || connecting) return;
            offer = null;
            ++generation;
            publish("loading", "");
            if (client.isReady()) {
                checkOwnership(generation);
                return;
            }
            connecting = true;
            client.startConnection(new BillingClientStateListener() {
                @Override public void onBillingSetupFinished(BillingResult result) {
                    activity.runOnUiThread(() -> {
                        connecting = false;
                        if (client == null) return;
                        if (ok(result)) checkOwnership(generation);
                        else publish("unavailable", "");
                    });
                }

                @Override public void onBillingServiceDisconnected() {
                    activity.runOnUiThread(() -> {
                        connecting = false;
                        ++generation;
                        offer = null;
                        publish("unavailable", "");
                    });
                }
            });
        });
    }

    private boolean verified(Purchase purchase) {
        if (!activity.getPackageName().equals(purchase.getPackageName())) return false;
        try {
            Signature check = Signature.getInstance("SHA1withRSA");
            check.initVerify(key);
            check.update(purchase.getOriginalJson().getBytes(StandardCharsets.UTF_8));
            return check.verify(Base64.decode(purchase.getSignature(), Base64.DEFAULT));
        } catch (GeneralSecurityException | IllegalArgumentException invalid) {
            return false;
        }
    }

    // Query again after checkout, when the activity resumes, and on restore.
    // Discard stale callbacks, including those received after destruction.
    private void checkOwnership(int request) {
        QueryPurchasesParams params = QueryPurchasesParams.newBuilder()
                .setProductType(BillingClient.ProductType.SUBS).build();
        client.queryPurchasesAsync(params, (result, purchases) -> activity.runOnUiThread(() -> {
            if (request != generation) return;
            if (!ok(result)) {
                publish("unavailable", "");
                return;
            }
            boolean pending = false;
            for (Purchase purchase : purchases) {
                if (!purchase.getProducts().contains(PRODUCT)) continue;
                if (purchase.getPurchaseState() == Purchase.PurchaseState.PENDING) {
                    pending = true;
                    continue;
                }
                if (purchase.getPurchaseState() != Purchase.PurchaseState.PURCHASED || !verified(purchase)) {
                    publish("unavailable", "");
                    return;
                }
                if (purchase.isAcknowledged()) {
                    publish("active", "");
                } else {
                    AcknowledgePurchaseParams ack = AcknowledgePurchaseParams.newBuilder()
                            .setPurchaseToken(purchase.getPurchaseToken()).build();
                    client.acknowledgePurchase(ack, response -> activity.runOnUiThread(() -> {
                        if (request == generation) publish(ok(response) ? "active" : "unavailable", "");
                    }));
                }
                return;
            }
            if (pending) publish("pending", "");
            else if (System.currentTimeMillis() >= END) publish("unavailable", "");
            else findPlan(request);
        }));
    }

    private void findPlan(int request) {
        QueryProductDetailsParams.Product product = QueryProductDetailsParams.Product.newBuilder()
                .setProductType(BillingClient.ProductType.SUBS).setProductId(PRODUCT).build();
        QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                .setProductList(Collections.singletonList(product)).build();
        client.queryProductDetailsAsync(params, (result, details) -> activity.runOnUiThread(() -> {
            if (request != generation) return;
            if (ok(result)) for (ProductDetails item : details.getProductDetailsList()) {
                List<ProductDetails.SubscriptionOfferDetails> plans = item.getSubscriptionOfferDetails();
                if (!PRODUCT.equals(item.getProductId()) || plans == null) continue;
                for (ProductDetails.SubscriptionOfferDetails plan : plans) {
                    if (!PLAN.equals(plan.getBasePlanId()) || plan.getOfferId() != null) continue;
                    List<ProductDetails.PricingPhase> phases = plan.getPricingPhases().getPricingPhaseList();
                    if (phases.size() != 1) continue;
                    ProductDetails.PricingPhase phase = phases.get(0);
                    if (!"P1M".equals(phase.getBillingPeriod()) || phase.getRecurrenceMode()
                            != ProductDetails.RecurrenceMode.NON_RECURRING) continue;
                    BillingFlowParams.ProductDetailsParams selection = BillingFlowParams.ProductDetailsParams
                            .newBuilder().setProductDetails(item).setOfferToken(plan.getOfferToken()).build();
                    offer = BillingFlowParams.newBuilder()
                            .setProductDetailsParamsList(Collections.singletonList(selection)).build();
                    publish("available", phase.getFormattedPrice());
                    return;
                }
            }
            publish("unavailable", "");
        }));
    }

    @JavascriptInterface public void subscribe() {
        activity.runOnUiThread(() -> {
            if (client == null || offer == null || System.currentTimeMillis() >= END) return;
            BillingFlowParams selection = offer;
            offer = null;
            publish("loading", "");
            if (!ok(client.launchBillingFlow(activity, selection))) refresh();
        });
    }

    void close() {
        ++generation;
        if (client != null) client.endConnection();
        client = null;
    }
}
