package com.medicareconnect.service;

public interface SmsSender {

    boolean isConfigured();

    void send(String recipient, String message);
}
