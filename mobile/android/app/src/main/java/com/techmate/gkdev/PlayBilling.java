package com.techmate.gkdev;

import android.app.Activity;
import android.webkit.WebView;
import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import com.android.billingclient.api.*;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import org.json.JSONException;
import org.json.JSONObject;

/** Only the production main frame may query Play or open its purchase sheet. */
final class PlayBilling implements PurchasesUpdatedListener {
    private static final String PRODUCT = "mate_plus_month";
    private static final String YEAR_PRODUCT = "mate_plus_year";
    private final Activity activity;
    private final BillingClient client;
    private final Set<String> pending = new LinkedHashSet<>();
    private JavaScriptReplyProxy page;
    private boolean connecting;
    private boolean buying;
    private String inFlight;
    private String activeProduct = PRODUCT;

    PlayBilling(Activity activity, WebView view, String origin) {
        this.activity = activity;
        client = BillingClient.newBuilder(activity)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection()
            .setListener(this).build();
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return;
        WebViewCompat.addWebMessageListener(view, "TechMateBilling", Collections.singleton(origin),
            (webView, message, source, mainFrame, reply) -> {
                if (!mainFrame || !origin.equals(source.toString())) return;
                page = reply;
                String action = message.getData();
                if (action != null && action.matches("refresh:(?:"
                    + PRODUCT + "|" + YEAR_PRODUCT + ")")) {
                    refresh(productOf(action.substring(8)));
                } else if (action != null && action.matches("buy:(?:"
                    + PRODUCT + "|" + YEAR_PRODUCT + "):[a-f0-9]{64}:[a-f0-9]{32}") && !buying) {
                    int first = action.indexOf(':', 4);
                    int second = action.indexOf(':', first + 1);
                    String productId = productOf(action.substring(4, first));
                    if (!client.isReady()) { send("error", "", productId, null, reply); return; }
                    pending.remove(productId);
                    buying = true;
                    activeProduct = productId;
                    product(action.substring(first + 1, second), action.substring(second + 1),
                        reply, productId);
                }
            });
    }

    private String productOf(String product) {
        return YEAR_PRODUCT.equals(product) ? YEAR_PRODUCT : PRODUCT;
    }

    private void send(String status, String value, String product, String checkoutId,
                      JavaScriptReplyProxy requester) {
        activity.runOnUiThread(() -> {
            if (page == null || requester != page || activity.isDestroyed()) return;
            try {
                JSONObject message = new JSONObject().put("status", status)
                    .put("value", value).put("product", product);
                if (checkoutId != null) message.put("checkoutId", checkoutId);
                page.postMessage(message.toString());
            } catch (JSONException ignored) { }
        });
    }

    private void failPending() {
        for (String productId : pending) send("error", "", productId, null, page);
        pending.clear();
    }

    private void refresh(String productId) {
        if (buying) return;
        pending.add(productOf(productId));
        pump();
    }

    // Process one product inquiry at a time so both price cards receive replies
    // even when startup calls queue behind the same BillingClient connection.
    private void pump() {
        if (connecting || buying || inFlight != null || pending.isEmpty()
            || page == null || activity.isDestroyed()) return;
        if (!client.isReady()) {
            connecting = true;
            client.startConnection(new BillingClientStateListener() {
                public void onBillingSetupFinished(BillingResult result) {
                    connecting = false;
                    if (ok(result)) pump();
                    else failPending();
                }
                public void onBillingServiceDisconnected() {
                    connecting = false;
                    buying = false;
                    inFlight = null;
                    failPending();
                }
            });
            return;
        }
        inFlight = pending.iterator().next();
        pending.remove(inFlight);
        restore(inFlight);
    }

    private boolean ok(BillingResult result) {
        return result.getResponseCode() == BillingClient.BillingResponseCode.OK;
    }

    private void restored(String productId) {
        if (productId.equals(inFlight)) inFlight = null;
        pump();
    }

    private void restore(String productId) {
        JavaScriptReplyProxy requester = page;
        client.queryPurchasesAsync(QueryPurchasesParams.newBuilder()
            .setProductType(BillingClient.ProductType.INAPP).build(), (result, purchases) -> {
            if (!ok(result)) {
                send("error", "", productId, null, requester);
                restored(productId);
                return;
            }
            if (!deliver(purchases, productId, requester))
                product(null, null, requester, productId);
            else restored(productId);
        });
    }

    private boolean deliver(List<Purchase> purchases, String requestedProduct,
                            JavaScriptReplyProxy requester) {
        if (purchases == null) return false;
        for (Purchase purchase : purchases) {
            String productId = purchase.getProducts().contains(YEAR_PRODUCT)
                ? YEAR_PRODUCT : PRODUCT;
            if (!productId.equals(requestedProduct)) continue;
            AccountIdentifiers identifiers = purchase.getAccountIdentifiers();
            String checkoutId = identifiers == null ? null : identifiers.getObfuscatedProfileId();
            if (purchase.getPurchaseState() == Purchase.PurchaseState.PURCHASED)
                send("verify", purchase.getPurchaseToken(), productId, checkoutId, requester);
            else send("pending", "", productId, checkoutId, requester);
            return true;
        }
        return false;
    }

    private void product(String account, String checkoutId, JavaScriptReplyProxy requester,
                         String productId) {
        boolean purchase = account != null;
        QueryProductDetailsParams.Product item = QueryProductDetailsParams.Product.newBuilder()
            .setProductId(productId).setProductType(BillingClient.ProductType.INAPP).build();
        client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder()
            .setProductList(Collections.singletonList(item)).build(), (result, details) ->
            activity.runOnUiThread(() -> {
                if (activity.isDestroyed() || requester != page) {
                    if (purchase) buying = false;
                    else restored(productId);
                    return;
                }
                ProductDetails.OneTimePurchaseOfferDetails offer = null;
                if (ok(result) && !details.getProductDetailsList().isEmpty())
                    offer = details.getProductDetailsList().get(0).getOneTimePurchaseOfferDetails();
                if (offer == null) {
                    if (purchase) buying = false;
                    send("error", "", productId, null, requester);
                    if (purchase) pump();
                    else restored(productId);
                    return;
                }
                if (!purchase) {
                    send("ready", offer.getFormattedPrice(), productId, null, requester);
                    restored(productId);
                    return;
                }
                ProductDetails product = details.getProductDetailsList().get(0);
                BillingFlowParams.ProductDetailsParams.Builder params =
                    BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(product);
                if (offer.getOfferToken() != null && !offer.getOfferToken().isEmpty())
                    params.setOfferToken(offer.getOfferToken());
                BillingFlowParams.Builder flow = BillingFlowParams.newBuilder()
                    .setObfuscatedAccountId(account)
                    .setObfuscatedProfileId(checkoutId)
                    .setProductDetailsParamsList(Collections.singletonList(params.build()));
                BillingResult launch = client.launchBillingFlow(activity, flow.build());
                if (!ok(launch)) {
                    buying = false;
                    send("error", "", productId, null, requester);
                    pump();
                }
            }));
    }

    @Override public void onPurchasesUpdated(BillingResult result, List<Purchase> purchases) {
        buying = false;
        if (ok(result) && deliverAny(purchases)) { pump(); return; }
        if (result.getResponseCode() == BillingClient.BillingResponseCode.USER_CANCELED ||
            result.getResponseCode() == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
            pending.add(activeProduct);
            pump();
        } else {
            send("error", "", activeProduct, null, page);
            pump();
        }
    }

    private boolean deliverAny(List<Purchase> purchases) {
        if (purchases == null || purchases.isEmpty()) return false;
        String productId = purchases.get(0).getProducts().contains(YEAR_PRODUCT)
            ? YEAR_PRODUCT : PRODUCT;
        return deliver(purchases, productId, page);
    }

    void close() {
        page = null;
        pending.clear();
        inFlight = null;
        client.endConnection();
    }
}
