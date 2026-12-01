package mg.rekail.service;

import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class AuthService {

    public String register() {
        return "Service d'inscription prêt";
    }

    public String login() {
        return "Service de connexion à implémenter";
    }
}