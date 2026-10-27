//
package com.medicareconnect.config;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.server.resource.authentication.*;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.*;
import javax.crypto.spec.SecretKeySpec;
import java.util.List;
@Configuration public class SecurityConfig {
 @Bean PasswordEncoder passwordEncoder(){return new BCryptPasswordEncoder();}
 @Bean JwtEncoder jwtEncoder(@Value("${app.jwt.secret}") String secret){return new NimbusJwtEncoder(new ImmutableSecret<>(secret.getBytes(java.nio.charset.StandardCharsets.UTF_8)));}
 @Bean JwtDecoder jwtDecoder(@Value("${app.jwt.secret}") String secret){return NimbusJwtDecoder.withSecretKey(new SecretKeySpec(secret.getBytes(java.nio.charset.StandardCharsets.UTF_8),"HmacSHA256")).macAlgorithm(MacAlgorithm.HS256).build();}
 @Bean CorsConfigurationSource cors(@Value("${app.cors.patient}") String patient,@Value("${app.cors.staff}") String staff){
  CorsConfiguration c=new CorsConfiguration();c.setAllowedOrigins(List.of(patient,staff));c.setAllowedMethods(List.of("GET","POST","PUT","PATCH","DELETE","OPTIONS"));c.setAllowedHeaders(List.of("Authorization","Content-Type"));
  UrlBasedCorsConfigurationSource s=new UrlBasedCorsConfigurationSource();s.registerCorsConfiguration("/**",c);return s;
 }
 @Bean SecurityFilterChain chain(HttpSecurity http) throws Exception {
  JwtAuthenticationConverter converter=new JwtAuthenticationConverter();JwtGrantedAuthoritiesConverter grants=new JwtGrantedAuthoritiesConverter();grants.setAuthoritiesClaimName("roles");grants.setAuthorityPrefix("ROLE_");converter.setJwtGrantedAuthoritiesConverter(grants);
  return http.csrf(csrf->csrf.disable()).cors(c->{})
   .sessionManagement(s->s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
   .authorizeHttpRequests(a->a.requestMatchers("/api/auth/**","/api/health").permitAll()
     .requestMatchers(HttpMethod.GET,"/api/doctors/**").permitAll()
     .requestMatchers("/api/admin/**").hasRole("ADMIN")
     .requestMatchers("/api/reception/**").hasAnyRole("ADMIN","RECEPTIONIST")
     .requestMatchers("/api/clinical/**").hasAnyRole("ADMIN","DOCTOR")
     .anyRequest().authenticated())
   .oauth2ResourceServer(o->o.jwt(j->j.jwtAuthenticationConverter(converter))).build();
 }
}
