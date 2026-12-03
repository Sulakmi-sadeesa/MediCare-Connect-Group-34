package com.medicareconnect.service;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.net.URI;

@Component
@ConfigurationProperties(prefix = "app.payhere")
public class PayHereProperties {

    private String merchantId = "";
    private String merchantSecret = "";
    private String notifyUrl = "";
    private String returnUrl = "";
    private String cancelUrl = "";
    private boolean sandbox = true;

    public String getMerchantId() {
        return merchantId;
    }

    public void setMerchantId(String merchantId) {
        this.merchantId = merchantId == null ? "" : merchantId.trim();
    }

    public String getMerchantSecret() {
        return merchantSecret;
    }

    public void setMerchantSecret(String merchantSecret) {
        this.merchantSecret = merchantSecret == null ? "" : merchantSecret;
    }

    public String getNotifyUrl() {
        return notifyUrl;
    }

    public void setNotifyUrl(String notifyUrl) {
        this.notifyUrl = notifyUrl == null ? "" : notifyUrl.trim();
    }

    public String getReturnUrl() {
        return returnUrl;
    }

    public void setReturnUrl(String returnUrl) {
        this.returnUrl = returnUrl == null ? "" : returnUrl.trim();
    }

    public String getCancelUrl() {
        return cancelUrl;
    }

    public void setCancelUrl(String cancelUrl) {
        this.cancelUrl = cancelUrl == null ? "" : cancelUrl.trim();
    }

    public boolean isSandbox() {
        return sandbox;
    }

    public void setSandbox(boolean sandbox) {
        this.sandbox = sandbox;
    }

    public String getCheckoutUrl() {
        return sandbox
                ? "https://sandbox.payhere.lk/pay/checkout"
                : "https://www.payhere.lk/pay/checkout";
    }

    public boolean isConfigured() {
        return !merchantId.isBlank()
                && !merchantSecret.isBlank()
                && isPublicHttpsUrl(notifyUrl)
                && isAbsoluteHttpUrl(returnUrl)
                && isAbsoluteHttpUrl(cancelUrl);
    }

    private boolean isAbsoluteHttpUrl(String value) {
        try {
            URI uri = URI.create(value);
            return uri.isAbsolute()
                    && ("http".equalsIgnoreCase(uri.getScheme())
                        || "https".equalsIgnoreCase(uri.getScheme()))
                    && uri.getHost() != null
                    && (sandbox || "https".equalsIgnoreCase(uri.getScheme()));
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }

    private boolean isPublicHttpsUrl(String value) {
        try {
            URI uri = URI.create(value);
            if (!uri.isAbsolute()
                    || !"https".equalsIgnoreCase(uri.getScheme())
                    || uri.getHost() == null) {
                return false;
            }
            String host = uri.getHost().toLowerCase();
            return !host.equals("localhost")
                    && !host.equals("127.0.0.1")
                    && !host.equals("::1");
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }
}
