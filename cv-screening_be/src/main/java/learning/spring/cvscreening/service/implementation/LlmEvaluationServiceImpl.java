package learning.spring.cvscreening.service.implementation;

import learning.spring.cvscreening.service.interfaces.LlmEvaluationService;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import okhttp3.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.Map;

@Service
public class LlmEvaluationServiceImpl implements LlmEvaluationService {

    private static final Logger log = LoggerFactory.getLogger(LlmEvaluationService.class);
    private static final int MAX_RETRIES = 2;

    @Value("${ai.gemini.api-key}")
    private String geminiApiKey;

    @Value("${ai.gemini.model}")
    private String geminiModel;

    private final OkHttpClient client;
    private final ObjectMapper objectMapper;

    public LlmEvaluationServiceImpl() {
        this.client = new OkHttpClient.Builder()
                .callTimeout(java.time.Duration.ofSeconds(90))
                .readTimeout(java.time.Duration.ofSeconds(90))
                .build();
        this.objectMapper = new ObjectMapper();
    }

    /**
     * LLM Evaluation: Evaluate CV against Job Description (cÃ³ retry logic)
     */
    @Override
    public JsonNode evaluateAndExtract(String cvText, String jdText, String criteriaJson, Map<String, Double> weights) {
        if (cvText == null || cvText.isBlank()) return createEmptyEvaluation();

        String systemInstruction = buildSystemPrompt(jdText, criteriaJson, weights);
        String promptText = "ÄÃ¢y lÃ  ná»™i dung CV cáº§n Ä‘Ã¡nh giÃ¡:\n\n" + cvText;
        String jsonPayload = buildGeminiPayload(systemInstruction, promptText);

        String url = String.format("https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s",
                geminiModel, geminiApiKey);

        RequestBody body = RequestBody.create(jsonPayload, MediaType.parse("application/json"));

        for (int attempt = 0; attempt <= MAX_RETRIES; attempt++) {
            Request request = new Request.Builder()
                    .url(url)
                    .post(body)
                    .build();

            try (Response response = client.newCall(request).execute()) {
                if (response.isSuccessful()) {
                    String responseBody = response.body().string();
                    JsonNode rootResponse = objectMapper.readTree(responseBody);

                    JsonNode candidates = rootResponse.path("candidates");
                    if (candidates.isArray() && candidates.size() > 0) {
                        String rawText = candidates.get(0).path("content").path("parts").get(0).path("text").asText();
                        JsonNode result = extractJsonFromMarkdown(rawText);
                        if (result != null && result.has("skillsScore")) {
                            return result;
                        }
                        log.warn("LLM returned invalid JSON, attempt {}", attempt + 1);
                    }

                    // Náº¿u response khÃ´ng há»£p lá»‡, retry
                    if (attempt < MAX_RETRIES) {
                        log.warn("Invalid LLM response, retry {}/{}", attempt + 1, MAX_RETRIES);
                        Thread.sleep((attempt + 1) * 3000L);
                        continue;
                    }

                    log.warn("Empty/invalid response from LLM after all retries");
                    return createEmptyEvaluation();
                }

                String errorBody = response.body() != null ? response.body().string() : "No body";
                int code = response.code();

                if ((code == 429 || code >= 500) && attempt < MAX_RETRIES) {
                    long waitMs = (attempt + 1) * 5000L; // 5s, 10s
                    log.warn("LLM API error (HTTP {}), retry {}/{} after {}ms", code, attempt + 1, MAX_RETRIES, waitMs);
                    Thread.sleep(waitMs);
                    continue;
                }

                log.error("LLM API error: HTTP {} - {}", code, errorBody);
                throw new RuntimeException("Failed LLM call: HTTP " + code);

            } catch (IOException e) {
                if (attempt < MAX_RETRIES) {
                    log.warn("Network error on LLM (attempt {}): {}", attempt + 1, e.getMessage());
                    try { Thread.sleep((attempt + 1) * 5000L); } catch (InterruptedException ie) { Thread.currentThread().interrupt(); }
                    continue;
                }
                log.error("Network error calling Gemini API: {}", e.getMessage(), e);
                throw new RuntimeException("Network error calling LLM API", e);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new RuntimeException("LLM evaluation interrupted", e);
            }
        }

        throw new RuntimeException("LLM evaluation failed after all retries");
    }

    private String buildSystemPrompt(String jdText, String criteriaJson, Map<String, Double> weights) {
        return "Báº¡n lÃ  má»™t chuyÃªn gia Tuyá»ƒn dá»¥ng NhÃ¢n sá»± (Recruiter) giÃ u kinh nghiá»‡m táº¡i má»™t cÃ´ng ty pháº§n má»m. " +
               "CÃ´ng ty tuyá»ƒn dá»¥ng cÃ¡c vá»‹ trÃ­ Ä‘a dáº¡ng: IT Developer, Tester/QA, Business Analyst, Marketing, Designer, DevOps, Data Analyst, v.v.\n\n" +
               "Nhiá»‡m vá»¥: Äá»c CV á»©ng viÃªn vÃ  Ä‘Ã¡nh giÃ¡ má»©c Ä‘á»™ phÃ¹ há»£p vá»›i Job Description (JD) bÃªn dÆ°á»›i.\n\n" +
               "=== JOB DESCRIPTION ===\n" +
               jdText + "\n\n" +
               "=== CRITERIA CONFIG (JSON) ===\n" +
               criteriaJson + "\n\n" +
               "=== SCORING WEIGHTS ===\n" +
               String.format("Skills: %.0f%%, Experience: %.0f%%, Education: %.0f%%\n\n",
                       weights.getOrDefault("skills", 0.5) * 100,
                       weights.getOrDefault("experience", 0.3) * 100,
                       weights.getOrDefault("education", 0.2) * 100) +
               "=== HÆ¯á»šNG DáºªN CHáº¤M ÄIá»‚M ===\n" +
               "Äiá»ƒm tá»« 0 Ä‘áº¿n 100 cho má»—i má»¥c. ÄÃ¡nh giÃ¡ kháº¯t khe nhÆ°ng cÃ´ng báº±ng:\n\n" +
               "Skills Score (Ká»¹ nÄƒng):\n" +
               "- 80-100: CÃ³ háº§u háº¿t Required Skills, cÃ³ cáº£ Nice-to-Have\n" +
               "- 60-79: CÃ³ pháº§n lá»›n Required Skills (>70%)\n" +
               "- 40-59: CÃ³ khoáº£ng má»™t ná»­a Required Skills\n" +
               "- 20-39: Thiáº¿u nhiá»u Required Skills quan trá»ng\n" +
               "- 0-19: Gáº§n nhÆ° khÃ´ng cÃ³ Required Skills nÃ o\n\n" +
               "Exp Score (Kinh nghiá»‡m):\n" +
               "- 80-100: VÆ°á»£t sá»‘ nÄƒm tá»‘i thiá»ƒu, cÃ³ kinh nghiá»‡m liÃªn quan trá»±c tiáº¿p\n" +
               "- 60-79: Äáº¡t sá»‘ nÄƒm tá»‘i thiá»ƒu, kinh nghiá»‡m phÃ¹ há»£p\n" +
               "- 40-59: Gáº§n Ä‘áº¡t sá»‘ nÄƒm tá»‘i thiá»ƒu hoáº·c kinh nghiá»‡m á»Ÿ lÄ©nh vá»±c lÃ¢n cáº­n\n" +
               "- 20-39: Kinh nghiá»‡m Ã­t hoáº·c khÃ´ng liÃªn quan\n" +
               "- 0-19: KhÃ´ng cÃ³ kinh nghiá»‡m Ä‘Ã¡ng ká»ƒ\n\n" +
               "Edu Score (Há»c váº¥n):\n" +
               "- 80-100: Báº±ng cáº¥p phÃ¹ há»£p hoáº·c cao hÆ¡n yÃªu cáº§u\n" +
               "- 60-79: Báº±ng cáº¥p liÃªn quan nhÆ°ng khÃ´ng chÃ­nh xÃ¡c ngÃ nh\n" +
               "- 40-59: CÃ³ báº±ng cáº¥p nhÆ°ng ngÃ nh khÃ¡c\n" +
               "- 0-39: KhÃ´ng Ä‘áº¡t yÃªu cáº§u há»c váº¥n\n\n" +
               "Recommendation:\n" +
               "- STRONG_YES: á»¨ng viÃªn xuáº¥t sáº¯c, nÃªn phá»ng váº¥n ngay (totalScore >= 80)\n" +
               "- YES: á»¨ng viÃªn tá»‘t, nÃªn phá»ng váº¥n (totalScore 65-79)\n" +
               "- MAYBE: CÃ³ tiá»m nÄƒng, cÃ¢n nháº¯c (totalScore 45-64)\n" +
               "- NO: KhÃ´ng phÃ¹ há»£p láº¯m (totalScore 25-44)\n" +
               "- STRONG_NO: HoÃ n toÃ n khÃ´ng phÃ¹ há»£p (totalScore < 25)\n\n" +
               "YÃŠU Cáº¦U: Tráº£ vá» JSON nghiÃªm ngáº·t theo schema dÆ°á»›i Ä‘Ã¢y. KHÃ”NG thÃªm giáº£i thÃ­ch ngoÃ i JSON. Viáº¿t nháº­n xÃ©t báº±ng TIáº¾NG VIá»†T.\n\n" +
               "JSON SCHEMA:\n" +
               "{\n" +
               "  \"candidateName\": \"TÃªn á»©ng viÃªn\",\n" +
               "  \"candidateEmail\": \"Email náº¿u tÃ¬m tháº¥y trong CV, null náº¿u khÃ´ng\",\n" +
               "  \"candidatePhone\": \"SÄT náº¿u tÃ¬m tháº¥y trong CV, null náº¿u khÃ´ng\",\n" +
               "  \"skillsScore\": 0-100,\n" +
               "  \"skillsReasoning\": \"LÃ½ do chi tiáº¿t\",\n" +
               "  \"expScore\": 0-100,\n" +
               "  \"expReasoning\": \"LÃ½ do chi tiáº¿t\",\n" +
               "  \"eduScore\": 0-100,\n" +
               "  \"eduReasoning\": \"LÃ½ do chi tiáº¿t\",\n" +
               "  \"matchedSkills\": [\"Ká»¹ nÄƒng Required cÃ³ trong CV\"],\n" +
               "  \"missingSkills\": [\"Ká»¹ nÄƒng Required bá»‹ thiáº¿u\"],\n" +
               "  \"niceToHaveMatched\": [\"Ká»¹ nÄƒng Nice-To-Have cÃ³ trong CV\"],\n" +
               "  \"strengths\": [\"Äiá»ƒm máº¡nh ná»•i báº­t cá»§a á»©ng viÃªn\"],\n" +
               "  \"redFlags\": [\"Cáº£nh bÃ¡o rá»§i ro náº¿u cÃ³\"],\n" +
               "  \"detectedYearsExp\": 0,\n" +
               "  \"detectedEducation\": \"TÃ³m táº¯t há»c váº¥n\",\n" +
               "  \"overallSummary\": \"TÃ³m táº¯t 2-3 cÃ¢u ngáº¯n gá»n vá» má»©c Ä‘á»™ phÃ¹ há»£p, káº¿t luáº­n nÃªn hay khÃ´ng nÃªn phá»ng váº¥n.\",\n" +
               "  \"recommendation\": \"STRONG_YES | YES | MAYBE | NO | STRONG_NO\"\n" +
               "}";
    }

    private String buildGeminiPayload(String systemInstruction, String promptText) {
        try {
            ObjectNode root = objectMapper.createObjectNode();

            ObjectNode systemInstructionNode = root.putObject("systemInstruction");
            ObjectNode systemParts = systemInstructionNode.putArray("parts").addObject();
            systemParts.put("text", systemInstruction);

            ObjectNode contentsNode = root.putArray("contents").addObject();
            contentsNode.put("role", "user");
            ObjectNode contentParts = contentsNode.putArray("parts").addObject();
            contentParts.put("text", promptText);

            // === GENERATION CONFIG ===
            // gemini-2.5-flash lÃ  "thinking model" â€” cÃ³ quÃ¡ trÃ¬nh suy luáº­n ná»™i bá»™
            // Äá»ƒ kháº¯c phá»¥c, cáº§n cáº¥u hÃ¬nh Ä‘áº§y Ä‘á»§:
            ObjectNode config = root.putObject("generationConfig");
            config.put("temperature", 0.0);    // KhÃ´ng random á»Ÿ output
            config.put("topK", 1);             // Chá»‰ chá»n token cÃ³ xÃ¡c suáº¥t cao nháº¥t
            config.put("topP", 1.0);           // KhÃ´ng cáº¯t long tail probability
            config.put("seed", 42);            // Seed cá»‘ Ä‘á»‹nh Ä‘á»ƒ tÃ¡i táº¡o káº¿t quáº£
            config.put("responseMimeType", "application/json");

            // === THINKING CONFIG (náº±m trong generationConfig) ===
            // Táº¯t quÃ¡ trÃ¬nh "suy nghÄ©" ná»™i bá»™ cá»§a gemini-2.5-flash.
            // Pháº§n thinking táº¡o chain-of-thought ngáº«u nhiÃªn â†’ gÃ¢y chÃªnh lá»‡ch Ä‘iá»ƒm.
            // thinkingBudget = 0 â†’ model chá»‰ tráº£ Ä‘iá»ƒm trá»±c tiáº¿p, khÃ´ng suy luáº­n dÃ i.
            ObjectNode thinkingConfig = config.putObject("thinkingConfig");
            thinkingConfig.put("thinkingBudget", 0);

            return objectMapper.writeValueAsString(root);
        } catch (Exception e) {
            log.error("Failed to build Gemini Payload", e);
            throw new RuntimeException("Failed to build gemini payload", e);
        }
    }

    private JsonNode extractJsonFromMarkdown(String text) {
        try {
            String cleanText = text.trim();
            if (cleanText.startsWith("```json")) {
                cleanText = cleanText.substring(7);
            } else if (cleanText.startsWith("```")) {
                cleanText = cleanText.substring(3);
            }
            if (cleanText.endsWith("```")) {
                cleanText = cleanText.substring(0, cleanText.length() - 3);
            }
            return objectMapper.readTree(cleanText.trim());
        } catch (Exception e) {
            log.warn("Failed to parse JSON from LLM response. Raw: [{}]", text);
            return createEmptyEvaluation();
        }
    }

    private JsonNode createEmptyEvaluation() {
        ObjectNode empty = objectMapper.createObjectNode();
        empty.put("candidateName", "N/A");
        empty.putNull("candidateEmail");
        empty.putNull("candidatePhone");
        empty.put("skillsScore", 0);
        empty.put("skillsReasoning", "Lá»—i phÃ¢n tÃ­ch LLM");
        empty.put("expScore", 0);
        empty.put("expReasoning", "Lá»—i phÃ¢n tÃ­ch LLM");
        empty.put("eduScore", 0);
        empty.put("eduReasoning", "Lá»—i phÃ¢n tÃ­ch LLM");
        empty.put("detectedYearsExp", 0);
        empty.put("detectedEducation", "");
        empty.put("overallSummary", "KhÃ´ng thá»ƒ cháº¡y AI Evaluation cho CV nÃ y");
        empty.put("recommendation", "NO");
        empty.putArray("matchedSkills");
        empty.putArray("missingSkills");
        empty.putArray("niceToHaveMatched");
        empty.putArray("strengths");
        empty.putArray("redFlags");
        return empty;
    }
}
