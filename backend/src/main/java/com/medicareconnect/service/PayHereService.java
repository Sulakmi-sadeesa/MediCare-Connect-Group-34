package com.medicareconnect.service;

import com.medicareconnect.entity.Payment;
import com.medicareconnect.entity.User;
import org.springframework.stereotype.Service;
import org.springframework.web.util.UriComponentsBuilder;

import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

@Service
public class PayHereService {

    private final PayHereProperties properties;

    public PayHereService(PayHereProperties properties) {
        this.properties = properties;
    }

    public boolean isConfigured() {
        return properties.isConfigured();
    }

    public String getCheckoutUrl() {
        return properties.getCheckoutUrl();
    }

    public Map<String, String> createCheckoutFields(
            Payment payment,
            String address,
            String city
    ) {
        User user = payment.patient.user;
        String[] name = splitName(user.fullName);
        String formattedAmount = payment.amount
                .setScale(2, RoundingMode.HALF_UP)
                .toPlainString();
        String orderId = orderId(payment.id);
        String currency = payment.currency.toUpperCase(Locale.ROOT);

        Map<String, String> fields = new LinkedHashMap<>();
        fields.put("merchant_id", properties.getMerchantId());
        fields.put("return_url", withPaymentId(properties.getReturnUrl(), payment.id));
        fields.put("cancel_url", withPaymentId(properties.getCancelUrl(), payment.id));
        fields.put("notify_url", properties.getNotifyUrl());
        fields.put("first_name", name[0]);
        fields.put("last_name", name[1]);
        fields.put("email", user.email.trim());
        fields.put("phone", user.phone.trim());
        fields.put("address", address.trim());
        fields.put("city", city.trim());
        fields.put("country", "Sri Lanka");
        fields.put("order_id", orderId);
        fields.put("items", "MediCare Connect payment " + payment.id);
        fields.put("currency", currency);
        fields.put("amount", formattedAmount);
        fields.put("hash", checkoutHash(
                properties.getMerchantId(),
                orderId,
                formattedAmount,
                currency,
                properties.getMerchantSecret()
        ));
        return fields;
    }

    public boolean isValidNotification(Map<String, String> parameters) {
        String merchantId = parameters.get("merchant_id");
        String orderId = parameters.get("order_id");
        String amount = parameters.get("payhere_amount");
        String currency = parameters.get("payhere_currency");
        String statusCode = parameters.get("status_code");
        String receivedSignature = parameters.get("md5sig");

        if (merchantId == null
                || orderId == null
                || amount == null
                || currency == null
                || statusCode == null
                || receivedSignature == null
                || !merchantId.equals(properties.getMerchantId())
                || !receivedSignature.matches("(?i)[0-9a-f]{32}")) {
            return false;
        }

        String expected = notificationHash(
                merchantId,
                orderId,
                amount,
                currency,
                statusCode,
                properties.getMerchantSecret()
        );
        return MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.US_ASCII),
                receivedSignature.toUpperCase(Locale.ROOT)
                        .getBytes(StandardCharsets.US_ASCII)
        );
    }

    public Long paymentIdFromOrderId(String orderId) {
        if (orderId == null || !orderId.matches("MC-[1-9][0-9]{0,17}")) {
            return null;
        }
        try {
            return Long.parseLong(orderId.substring(3));
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    public static String orderId(Long paymentId) {
        return "MC-" + paymentId;
    }

    public static String checkoutMarker(Long paymentId) {
        return "PAYHERE-ORDER-" + orderId(paymentId);
    }

    static String checkoutHash(
            String merchantId,
            String orderId,
            String amount,
            String currency,
            String merchantSecret
    ) {
        return md5Upper(
                merchantId + orderId + amount + currency + md5Upper(merchantSecret)
        );
    }

    static String notificationHash(
            String merchantId,
            String orderId,
            String amount,
            String currency,
            String statusCode,
            String merchantSecret
    ) {
        return md5Upper(
                merchantId + orderId + amount + currency + statusCode
                        + md5Upper(merchantSecret)
        );
    }

    private String withPaymentId(String url, Long paymentId) {
        return UriComponentsBuilder.fromUriString(url)
                .queryParam("paymentId", paymentId)
                .build()
                .toUriString();
    }

    private String[] splitName(String fullName) {
        String normalized = fullName == null ? "" : fullName.trim();
        if (normalized.isBlank()) {
            return new String[]{"Patient", "Account"};
        }
        int separator = normalized.indexOf(' ');
        if (separator < 0) {
            return new String[]{normalized, "Patient"};
        }
        return new String[]{
                normalized.substring(0, separator),
                normalized.substring(separator + 1).trim()
        };
    }

    private static String md5Upper(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("MD5")
                    .digest(value.getBytes(StandardCharsets.UTF_8));
            StringBuilder result = new StringBuilder(digest.length * 2);
            for (byte item : digest) {
                result.append(String.format(Locale.ROOT, "%02X", item & 0xff));
            }
            return result.toString();
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("MD5 is unavailable for PayHere signature processing", ex);
        }
    }
}
