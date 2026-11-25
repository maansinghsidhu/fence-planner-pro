package app.fenceplanner.pro;

import android.app.Activity;
import android.util.Log;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.AcknowledgePurchaseResponseListener;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.List;

@CapacitorPlugin(name = "InAppBilling")
public class InAppBillingPlugin extends Plugin implements PurchasesUpdatedListener {

    private static final String TAG = "InAppBilling";

    private BillingClient billingClient;
    private PluginCall pendingPurchaseCall;

    @PluginMethod
    public void initialize(PluginCall call) {
        if (billingClient != null && billingClient.isReady()) {
            JSObject ret = new JSObject();
            ret.put("available", true);
            call.resolve(ret);
            return;
        }
        if (billingClient != null
            && billingClient.getConnectionState() == BillingClient.ConnectionState.CONNECTING) {
            call.reject("Billing client is still connecting.");
            return;
        }
        try {
            billingClient = BillingClient.newBuilder(getContext())
                .setListener(this)
                .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                .build();
        } catch (Exception e) {
            Log.e(TAG, "Could not build billing client", e);
            call.reject("Billing client could not be created: " + e.getMessage());
            return;
        }
        billingClient.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(BillingResult billingResult) {
                JSObject ret = new JSObject();
                ret.put("available",
                    billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK);
                call.resolve(ret);
            }

            @Override
            public void onBillingServiceDisconnected() {
                JSObject ret = new JSObject();
                ret.put("available", false);
                call.resolve(ret);
            }
        });
    }

    private boolean ensureReady(PluginCall call) {
        if (billingClient == null || !billingClient.isReady()) {
            call.reject("Billing is not ready. Call initialize() first.");
            return false;
        }
        return true;
    }

    private String productType(PluginCall call) {
        String type = call.getString("type", "inapp");
        return "subs".equals(type) ? BillingClient.ProductType.SUBS : BillingClient.ProductType.INAPP;
    }

    private List<String> productIds(PluginCall call) {
        List<String> out = new ArrayList<>();
        JSArray ids = call.getArray("productIds");
        if (ids != null) {
            for (int i = 0; i < ids.length(); i++) {
                String v = ids.optString(i, null);
                if (v != null) {
                    out.add(v);
                }
            }
        }
        return out;
    }

    private QueryProductDetailsParams buildQuery(List<String> ids, String type) {
        List<QueryProductDetailsParams.Product> products = new ArrayList<>();
        for (String id : ids) {
            products.add(QueryProductDetailsParams.Product.newBuilder()
                .setProductId(id)
                .setProductType(type)
                .build());
        }
        return QueryProductDetailsParams.newBuilder().setProductList(products).build();
    }

    private String firstProduct(Purchase purchase) {
        List<String> products = purchase.getProducts();
        return products == null || products.isEmpty() ? "" : products.get(0);
    }

    @PluginMethod
    public void queryProducts(PluginCall call) {
        if (!ensureReady(call)) {
            return;
        }
        final List<String> ids = productIds(call);
        final String type = productType(call);
        if (ids.isEmpty()) {
            JSObject ret = new JSObject();
            ret.put("products", new JSArray());
            call.resolve(ret);
            return;
        }
        billingClient.queryProductDetailsAsync(buildQuery(ids, type),
            (billingResult, productDetailsList) -> {
                if (billingResult.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    call.reject("Product lookup failed: " + billingResult.getDebugMessage());
                    return;
                }
                JSArray out = new JSArray();
                if (productDetailsList != null) {
                    for (ProductDetails details : productDetailsList) {
                        JSObject item = new JSObject();
                        item.put("productId", details.getProductId());
                        item.put("title", details.getTitle());
                        item.put("description", details.getDescription());
                        String price = "";
                        String currency = "";
                        ProductDetails.OneTimePurchaseOfferDetails oneTime =
                            details.getOneTimePurchaseOfferDetails();
                        if (oneTime != null) {
                            price = oneTime.getFormattedPrice();
                            currency = oneTime.getPriceCurrencyCode();
                        } else {
                            List<ProductDetails.SubscriptionOfferDetails> subs =
                                details.getSubscriptionOfferDetails();
                            if (subs != null && !subs.isEmpty()) {
                                List<ProductDetails.PricingPhase> phases =
                                    subs.get(0).getPricingPhases().getPricingPhaseList();
                                if (!phases.isEmpty()) {
                                    price = phases.get(0).getFormattedPrice();
                                    currency = phases.get(0).getPriceCurrencyCode();
                                }
                            }
                        }
                        item.put("price", price);
                        item.put("currency", currency);
                        out.put(item);
                    }
                }
                JSObject ret = new JSObject();
                ret.put("products", out);
                call.resolve(ret);
            });
    }

    @PluginMethod
    public void purchase(PluginCall call) {
        if (!ensureReady(call)) {
            return;
        }
        final String productId = call.getString("productId");
        if (productId == null || productId.isEmpty()) {
            call.reject("productId is required.");
            return;
        }
        final String type = productType(call);
        List<String> single = new ArrayList<>();
        single.add(productId);
        billingClient.queryProductDetailsAsync(buildQuery(single, type),
            (billingResult, productDetailsList) -> {
                if (billingResult.getResponseCode() != BillingClient.BillingResponseCode.OK
                    || productDetailsList == null || productDetailsList.isEmpty()) {
                    call.reject("Product is not available for purchase: "
                        + (billingResult != null ? billingResult.getDebugMessage() : "unknown error"));
                    return;
                }
                ProductDetails details = productDetailsList.get(0);
                BillingFlowParams.ProductDetailsParams.Builder builder =
                    BillingFlowParams.ProductDetailsParams.newBuilder()
                        .setProductDetails(details);
                ProductDetails.OneTimePurchaseOfferDetails oneTime =
                    details.getOneTimePurchaseOfferDetails();
                if (oneTime != null) {
                    builder.setOfferToken(null);
                } else {
                    List<ProductDetails.SubscriptionOfferDetails> subs =
                        details.getSubscriptionOfferDetails();
                    if (subs == null || subs.isEmpty()) {
                        call.reject("No purchasable offer found for " + productId + ".");
                        return;
                    }
                    builder.setOfferToken(subs.get(0).getOfferToken());
                }
                Activity activity = getActivity();
                if (activity == null) {
                    call.reject("No activity available to show the purchase dialog.");
                    return;
                }
                pendingPurchaseCall = call;
                List<BillingFlowParams.ProductDetailsParams> paramsList = new ArrayList<>();
                paramsList.add(builder.build());
                BillingFlowParams flowParams = BillingFlowParams.newBuilder()
                    .setProductDetailsParamsList(paramsList)
                    .build();
                BillingResult launchResult = billingClient.launchBillingFlow(activity, flowParams);
                if (launchResult.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    pendingPurchaseCall = null;
                    call.reject("Could not open the purchase dialog: " + launchResult.getDebugMessage());
                }
            });
    }

    @Override
    public void onPurchasesUpdated(BillingResult billingResult, List<Purchase> purchases) {
        PluginCall call = pendingPurchaseCall;
        pendingPurchaseCall = null;
        if (call == null) {
            return;
        }
        switch (billingResult.getResponseCode()) {
            case BillingClient.BillingResponseCode.OK:
                if (purchases == null || purchases.isEmpty()) {
                    call.reject("Purchase completed without a purchase record.");
                    return;
                }
                Purchase purchase = purchases.get(0);
                JSObject ret = new JSObject();
                ret.put("purchaseToken", purchase.getPurchaseToken());
                ret.put("productId", firstProduct(purchase));
                ret.put("orderId", purchase.getOrderId());
                ret.put("acknowledged", purchase.isAcknowledged());
                call.resolve(ret);
                break;
            case BillingClient.BillingResponseCode.USER_CANCELED:
                call.reject("Purchase cancelled.");
                break;
            default:
                call.reject("Purchase failed: " + billingResult.getDebugMessage());
                break;
        }
    }

    @PluginMethod
    public void acknowledge(PluginCall call) {
        if (!ensureReady(call)) {
            return;
        }
        String token = call.getString("purchaseToken");
        if (token == null || token.isEmpty()) {
            call.reject("purchaseToken is required.");
            return;
        }
        AcknowledgePurchaseParams params = AcknowledgePurchaseParams.newBuilder()
            .setPurchaseToken(token)
            .build();
        billingClient.acknowledgePurchase(params,
            (AcknowledgePurchaseResponseListener) (billingResult) -> {
                JSObject ret = new JSObject();
                boolean ok = billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK;
                ret.put("acknowledged", ok);
                if (ok) {
                    call.resolve(ret);
                } else {
                    call.reject("Could not acknowledge purchase: " + billingResult.getDebugMessage());
                }
            });
    }

    @PluginMethod
    public void restore(PluginCall call) {
        if (!ensureReady(call)) {
            return;
        }
        final List<String> ids = productIds(call);
        final String type = productType(call);
        QueryPurchasesParams params = QueryPurchasesParams.newBuilder()
            .setProductType(type)
            .build();
        billingClient.queryPurchasesAsync(params, (billingResult, purchases) -> {
            if (billingResult.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                call.reject("Could not read purchases: " + billingResult.getDebugMessage());
                return;
            }
            JSArray out = new JSArray();
            if (purchases != null) {
                for (Purchase purchase : purchases) {
                    String productId = firstProduct(purchase);
                    if (!ids.isEmpty() && !ids.contains(productId)) {
                        continue;
                    }
                    JSObject item = new JSObject();
                    item.put("productId", productId);
                    item.put("purchaseToken", purchase.getPurchaseToken());
                    item.put("orderId", purchase.getOrderId());
                    out.put(item);
                }
            }
            JSObject ret = new JSObject();
            ret.put("purchases", out);
            call.resolve(ret);
        });
    }
}
