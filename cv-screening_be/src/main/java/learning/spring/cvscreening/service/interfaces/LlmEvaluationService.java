package learning.spring.cvscreening.service.interfaces;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.Map;

public interface LlmEvaluationService {
    JsonNode evaluateAndExtract(String cvText, String jdText, String criteriaJson, Map<String, Double> weights);
}
