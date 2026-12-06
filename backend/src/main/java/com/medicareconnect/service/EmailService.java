package com.medicareconnect.service;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Service
public class EmailService {

    private final ObjectProvider<JavaMailSender> sender;
    private final String from;

    public EmailService(
            ObjectProvider<JavaMailSender> sender,
            @Value("${app.reset.sender:}") String from
    ) {
        this.sender = sender;
        this.from = from;
    }

    public void check() {

        if (from.isBlank() || sender.getIfAvailable() == null) {

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Email service unavailable."
            );
        }
    }

    public void send(String email, String otp) {

        check();

        try {

            var mail = sender.getObject();
            var message = mail.createMimeMessage();

            var helper = new MimeMessageHelper(
                    message,
                    false,
                    "UTF-8"
            );

            helper.setFrom(from);
            helper.setTo(email);

            helper.setSubject(
                    "MediCare Connect | Password Reset"
            );

            String html = """
                <div style="font-family:Arial;
                            color:#142b50;
                            background:#f0f5ff;
                            padding:30px;">

                    <div style="max-width:500px;
                                margin:auto;
                                background:white;
                                border-radius:15px;
                                padding:30px;">

                        <h2 style="color:#142b50;">
                            MEDICARE CONNECT
                        </h2>

                        <hr>

                        <h3>Password Reset Verification</h3>

                        <p>
                            We received a request to reset
                            your MediCare Connect password.
                        </p>

                        <p>Your verification code is:</p>

                        <div style="background:#edf5ff;
                                    color:#2862ef;
                                    padding:20px;
                                    text-align:center;
                                    font-size:32px;
                                    font-weight:bold;
                                    letter-spacing:8px;
                                    border-radius:10px;">
                            %s
                        </div>

                        <p>
                            This code will expire in
                            <strong>5 minutes.</strong>
                        </p>

                        <p>
                            Never share this verification
                            code with anyone.
                        </p>

                        <p>
                            If you did not request a password
                            reset, please ignore this email.
                        </p>

                        <hr>

                        <p style="font-size:12px;color:#687b99;">
                            MediCare Connect Healthcare System
                        </p>

                    </div>
                </div>
                """.formatted(otp);

            helper.setText(html, true);

            mail.send(message);

        } catch (Exception e) {

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Email service unavailable."
            );
        }
    }
}