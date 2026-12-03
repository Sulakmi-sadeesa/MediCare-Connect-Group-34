package com.medicareconnect.service;

import org.springframework.stereotype.Component;

import java.security.SecureRandom;

@Component
public class TemporaryPasswordGenerator {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String UPPERCASE = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    private static final String LOWERCASE = "abcdefghijkmnopqrstuvwxyz";
    private static final String DIGITS = "23456789";
    private static final String SYMBOLS = "!@#$%&*+-_";
    private static final String ALL_CHARACTERS =
            UPPERCASE + LOWERCASE + DIGITS + SYMBOLS;
    private static final int PASSWORD_LENGTH = 20;

    public String generate() {
        char[] password = new char[PASSWORD_LENGTH];
        password[0] = pick(UPPERCASE);
        password[1] = pick(LOWERCASE);
        password[2] = pick(DIGITS);
        password[3] = pick(SYMBOLS);

        for (int i = 4; i < password.length; i++) {
            password[i] = pick(ALL_CHARACTERS);
        }

        for (int i = password.length - 1; i > 0; i--) {
            int swapIndex = RANDOM.nextInt(i + 1);
            char current = password[i];
            password[i] = password[swapIndex];
            password[swapIndex] = current;
        }

        return new String(password);
    }

    private char pick(String characters) {
        return characters.charAt(RANDOM.nextInt(characters.length()));
    }
}
