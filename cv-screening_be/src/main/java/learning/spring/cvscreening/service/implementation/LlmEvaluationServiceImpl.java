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
     * LLM Evaluation: Evaluate CV against Job Description (có retry logic)
     */
    @Override
    public JsonNode evaluateAndExtract(String cvText, String jdText, String criteriaJson, Map<String, Double> weights) {
        if (cvText == null || cvText.isBlank()) return createEmptyEvaluation();

        String systemInstruction = buildSystemPrompt(jdText, criteriaJson, weights);
        String promptText = "Đây là nội dung CV cần đánh giá:\n\n" + cvText;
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

                    // Nếu response không hợp lệ, retry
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
        return "Bạn là một chuyên gia Tuyển dụng Nhân sự (Recruiter) giàu kinh nghiệm tại một công ty phần mềm. " +
               "Công ty tuyển dụng các vị trí đa dạng: IT Developer, Tester/QA, Business Analyst, Marketing, Designer, DevOps, Data Analyst, v.v.\n\n" +
               "Nhiệm vụ: Đọc CV ứng viên và đánh giá mức độ phù hợp với Job Description (JD) bên dưới.\n\n" +
               "=== JOB DESCRIPTION ===\n" +
               jdText + "\n\n" +
               "=== CRITERIA CONFIG (JSON) ===\n" +
               criteriaJson + "\n\n" +
               "=== SCORING WEIGHTS ===\n" +
               String.format("Skills: %.0f%%, Experience: %.0f%%, Education: %.0f%%\n\n",
                       weights.getOrDefault("skills", 0.5) * 100,
                       weights.getOrDefault("experience", 0.3) * 100,
                       weights.getOrDefault("education", 0.2) * 100) +
               "=== HƯỚNG DẪN CHẤM ĐIỂM ===\n" +
               "Điểm từ 0 đến 100 cho mỗi mục. Đánh giá khắt khe nhưng công bằng:\n\n" +
               "Skills Score (Kỹ năng):\n" +
               "- 80-100: Có hầu hết Required Skills, có cả Nice-to-Have\n" +
               "- 60-79: Có phần lớn Required Skills (>70%)\n" +
               "- 40-59: Có khoảng một nửa Required Skills\n" +
               "- 20-39: Thiếu nhiều Required Skills quan trọng\n" +
               "- 0-19: Gần như không có Required Skills nào\n\n" +
               "Exp Score (Kinh nghiệm):\n" +
               "- 80-100: Vượt số năm tối thiểu, có kinh nghiệm liên quan trực tiếp\n" +
               "- 60-79: Đạt số năm tối thiểu, kinh nghiệm phù hợp\n" +
               "- 40-59: Gần đạt số năm tối thiểu hoặc kinh nghiệm ở lĩnh vực lân cận\n" +
               "- 20-39: Kinh nghiệm ít hoặc không liên quan\n" +
               "- 0-19: Không có kinh nghiệm đáng kể\n\n" +
               "Edu Score (Học vấn):\n" +
               "- 80-100: Bằng cấp phù hợp hoặc cao hơn yêu cầu\n" +
               "- 60-79: Bằng cấp liên quan nhưng không chính xác ngành\n" +
               "- 40-59: Có bằng cấp nhưng ngành khác\n" +
               "- 0-39: Không đạt yêu cầu học vấn\n\n" +
               "Recommendation:\n" +
               "- STRONG_YES: Ứng viên xuất sắc, nên phỏng vấn ngay (totalScore >= 80)\n" +
               "- YES: Ứng viên tốt, nên phỏng vấn (totalScore 65-79)\n" +
               "- MAYBE: Có tiềm năng, cân nhắc (totalScore 45-64)\n" +
               "- NO: Không phù hợp lắm (totalScore 25-44)\n" +
               "- STRONG_NO: Hoàn toàn không phù hợp (totalScore < 25)\n\n" +
               "YÊU CẦU: Trả về JSON nghiêm ngặt theo schema dưới đây. KHÔNG thêm giải thích ngoài JSON. Viết nhận xét bằng TIẾNG VIỆT.\n\n" +
               "JSON SCHEMA:\n" +
               "{\n" +
               "  \"candidateName\": \"Tên ứng viên\",\n" +
               "  \"candidateEmail\": \"Email nếu tìm thấy trong CV, null nếu không\",\n" +
               "  \"candidatePhone\": \"SĐT nếu tìm thấy trong CV, null nếu không\",\n" +
               "  \"skillsScore\": 0-100,\n" +
               "  \"skillsReasoning\": \"Lý do chi tiết\",\n" +
               "  \"expScore\": 0-100,\n" +
               "  \"expReasoning\": \"Lý do chi tiết\",\n" +
               "  \"eduScore\": 0-100,\n" +
               "  \"eduReasoning\": \"Lý do chi tiết\",\n" +
               "  \"matchedSkills\": [\"Kỹ năng Required có trong CV\"],\n" +
               "  \"missingSkills\": [\"Kỹ năng Required bị thiếu\"],\n" +
               "  \"niceToHaveMatched\": [\"Kỹ năng Nice-To-Have có trong CV\"],\n" +
               "  \"strengths\": [\"Điểm mạnh nổi bật của ứng viên\"],\n" +
               "  \"redFlags\": [\"Cảnh báo rủi ro nếu có\"],\n" +
               "  \"detectedYearsExp\": 0,\n" +
               "  \"detectedEducation\": \"Tóm tắt học vấn\",\n" +
               "  \"overallSummary\": \"Tóm tắt 2-3 câu ngắn gọn về mức độ phù hợp, kết luận nên hay không nên phỏng vấn.\",\n" +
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
            // gemini-2.5-flash là "thinking model" — có quá trình suy luận nội bộ
            // Để khắc phục, cần cấu hình đầy đủ:
            ObjectNode config = root.putObject("generationConfig");
            config.put("temperature", 0.0);    // Không random ở output
            config.put("topK", 1);             // Chỉ chọn token có xác suất cao nhất
            config.put("topP", 1.0);           // Không cắt long tail probability
            config.put("seed", 42);            // Seed cố định để tái tạo kết quả
            config.put("responseMimeType", "application/json");

            // === THINKING CONFIG (nằm trong generationConfig) ===
            // Tắt quá trình "suy nghĩ" nội bộ của gemini-2.5-flash.
            // Phần thinking tạo chain-of-thought ngẫu nhiên → gây chênh lệch điểm.
            // thinkingBudget = 0 → model chỉ trả điểm trực tiếp, không suy luận dài.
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
        empty.put("skillsReasoning", "Lỗi phân tích LLM");
        empty.put("expScore", 0);
        empty.put("expReasoning", "Lỗi phân tích LLM");
        empty.put("eduScore", 0);
        empty.put("eduReasoning", "Lỗi phân tích LLM");
        empty.put("detectedYearsExp", 0);
        empty.put("detectedEducation", "");
        empty.put("overallSummary", "Không thể chạy AI Evaluation cho CV này");
        empty.put("recommendation", "NO");
        empty.putArray("matchedSkills");
        empty.putArray("missingSkills");
        empty.putArray("niceToHaveMatched");
        empty.putArray("strengths");
        empty.putArray("redFlags");
        return empty;
    }
}
