package com.maintenex.backend.controller;

import com.maintenex.backend.dto.EquipementKpiDTO;
import com.maintenex.backend.dto.EquipementStatDTO;
import com.maintenex.backend.service.EquipementService;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/stats")
@CrossOrigin(origins = "http://localhost:4200")
public class StatsController {

    private final EquipementService equipementService;

    public StatsController(EquipementService equipementService) {
        this.equipementService = equipementService;
    }

    @GetMapping("/equipements")
    public List<EquipementStatDTO> getAllStats() {
        return equipementService.getStatistiquesParEquipement();
    }

    @GetMapping("/pannes-par-equipement")
    public List<EquipementKpiDTO> getPannesParEquipement() {
        return equipementService.getStatistiquesParEquipement().stream()
                .map(s -> new EquipementKpiDTO(s.code(), s.nom(), s.nbPannes()))
                .toList();
    }

    @GetMapping("/mttr")
    public Map<String, Object> getMttr() {
        List<EquipementStatDTO> stats = equipementService.getStatistiquesParEquipement();
        double globalMttr = stats.stream()
                .filter(s -> s.mttrMinutes() > 0)
                .mapToDouble(EquipementStatDTO::mttrMinutes)
                .average()
                .orElse(0.0);
        Map<String, Object> result = new HashMap<>();
        result.put("mttrGlobalMinutes", Math.round(globalMttr * 100.0) / 100.0);
        result.put("parEquipement", stats);
        return result;
    }

    @GetMapping("/cout-par-equipement")
    public List<EquipementKpiDTO> getCoutParEquipement() {
        return equipementService.getStatistiquesParEquipement().stream()
                .map(s -> new EquipementKpiDTO(s.code(), s.nom(), s.coutTotal()))
                .toList();
    }
}