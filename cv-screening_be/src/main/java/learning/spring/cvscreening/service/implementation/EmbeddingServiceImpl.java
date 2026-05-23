package learning.spring.cvscreening.service.implementation;

import learning.spring.cvscreening.service.interfaces.EmbeddingService;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import okhttp3.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

@Service
public class EmbeddingServiceImpl implements EmbeddingService {

    private static final Logger log = LoggerFactory.getLogger(EmbeddingService.class);
    private static final int MAX_RETRIES = 2;
    private static final int MAX_TEXT_LENGTH = 8000;
    // Sá»‘ lÆ°á»£ng text tá»‘i Ä‘a má»—i láº§n gá»i batchEmbedContents Ä‘á»ƒ trÃ¡nh payload quÃ¡ lá»›n
    private static final int BATCH_CHUNK_SIZE = 50;

    @Value("${ai.gemini.api-key}")
    private String geminiApiKey;

    @Value("${ai.gemini.embedding-model}")
    private String geminiEmbeddingModel;

    private final OkHttpClient client;
    private final ObjectMapper objectMapper;

    public EmbeddingServiceImpl() {
        this.client = new OkHttpClient.Builder()
                .callTimeout(java.time.Duration.ofSeconds(60))
                .readTimeout(java.time.Duration.ofSeconds(60))
                .build();
        this.objectMapper = new ObjectMapper();
    }

    /**
     * Láº¥y Vector Embedding tá»« Gemini API (cÃ³ retry logic) â€” cho 1 text duy nháº¥t
     */
    @Override
    public double[] embed(String text) {
        if (text == null || text.trim().isEmpty()) {
            return new double[0];
        }

        String safeText = truncateSmartly(text, MAX_TEXT_LENGTH);

        String url = String.format("https://generativelanguage.googleapis.com/v1beta/%s:embedContent?key=%s",
                geminiEmbeddingModel, geminiApiKey);

        String jsonPayload = String.format("{\"model\": \"%s\", \"content\": {\"parts\": [{\"text\": %s}]}}",
                geminiEmbeddingModel,
                objectMapper.valueToTree(safeText).toString());

        RequestBody body = RequestBody.create(jsonPayload, MediaType.parse("application/json"));

        for (int attempt = 0; attempt <= MAX_RETRIES; attempt++) {
            Request request = new Request.Builder()
                    .url(url)
                    .post(body)
                    .build();

            try (Response response = client.newCall(request).execute()) {
                if (response.isSuccessful()) {
                    JsonNode rootResponse = objectMapper.readTree(response.body().string());
                    JsonNode valuesNode = rootResponse.path("embedding").path("values");

                    if (valuesNode.isArray() && valuesNode.size() > 0) {
                        double[] vector = new double[valuesNode.size()];
                        for (int i = 0; i < valuesNode.size(); i++) {
                            vector[i] = valuesNode.get(i).asDouble();
                        }
                        return vector;
                    }
                    throw new RuntimeException("Unexpected embedding response format");
                }

                String errorBody = response.body() != null ? response.body().string() : "No body";
                int code = response.code();

                // Retry on 429 (rate limit) or 5xx (server error)
                if ((code == 429 || code >= 500) && attempt < MAX_RETRIES) {
                    long waitMs = (attempt + 1) * 3000L; // 3s, 6s
                    log.warn("Embedding API error (HTTP {}), retry {}/{} after {}ms", code, attempt + 1, MAX_RETRIES, waitMs);
                    Thread.sleep(waitMs);
                    continue;
                }

                log.error("Embedding API error: HTTP {} - {}", code, errorBody);
                throw new RuntimeException("Failed to get embedding: HTTP " + code);

            } catch (IOException e) {
                if (attempt < MAX_RETRIES) {
                    log.warn("Network error on embedding (attempt {}): {}", attempt + 1, e.getMessage());
                    try { Thread.sleep((attempt + 1) * 3000L); } catch (InterruptedException ie) { Thread.currentThread().interrupt(); }
                    continue;
                }
                log.error("Network error calling Gemini Embedding API: {}", e.getMessage(), e);
                throw new RuntimeException("Network error calling embedding API", e);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new RuntimeException("Embedding interrupted", e);
            }
        }

        throw new RuntimeException("Embedding failed after all retries");
    }

    /**
     * BATCH EMBEDDING: Gá»­i nhiá»u text cÃ¹ng lÃºc trong 1 request API duy nháº¥t.
     * Thay vÃ¬ gá»i embed() N láº§n (N request) â†’ gá»i batchEmbed() 1 láº§n (1 request).
     * Náº¿u danh sÃ¡ch > BATCH_CHUNK_SIZE (50), tá»± Ä‘á»™ng chia thÃ nh nhiá»u batch nhá».
     *
     * @param texts Danh sÃ¡ch cÃ¡c Ä‘oáº¡n text cáº§n embed (vÃ­ dá»¥: ná»™i dung cÃ¡c CV)
     * @return Danh sÃ¡ch vector tÆ°Æ¡ng á»©ng, cÃ¹ng thá»© tá»± vá»›i input
     */
    @Override
    public List<double[]> batchEmbed(List<String> texts) {
        if (texts == null || texts.isEmpty()) {
            return new ArrayList<>();
        }

        List<double[]> allVectors = new ArrayList<>();

        // Chia thÃ nh cÃ¡c chunk nhá» (má»—i chunk tá»‘i Ä‘a BATCH_CHUNK_SIZE = 50 texts)
        // Ä‘á»ƒ trÃ¡nh request body quÃ¡ lá»›n gÃ¢y lá»—i 413 hoáº·c timeout
        for (int chunkStart = 0; chunkStart < texts.size(); chunkStart += BATCH_CHUNK_SIZE) {
            int chunkEnd = Math.min(chunkStart + BATCH_CHUNK_SIZE, texts.size());
            List<String> chunk = texts.subList(chunkStart, chunkEnd);
            log.info("  Batch embedding chunk [{}-{}] / {} texts", chunkStart + 1, chunkEnd, texts.size());

            List<double[]> chunkVectors = batchEmbedChunk(chunk);
            allVectors.addAll(chunkVectors);

            // Náº¿u cÃ²n chunk tiáº¿p theo, nghá»‰ 1s Ä‘á»ƒ trÃ¡nh rate limit
            if (chunkEnd < texts.size()) {
                try { Thread.sleep(1000); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            }
        }

        return allVectors;
    }

    /**
     * Gá»i endpoint batchEmbedContents cho 1 chunk texts (tá»‘i Ä‘a 50 items)
     */
    private List<double[]> batchEmbedChunk(List<String> texts) {
        String url = String.format("https://generativelanguage.googleapis.com/v1beta/%s:batchEmbedContents?key=%s",
                geminiEmbeddingModel, geminiApiKey);

        // Build request body theo format Gemini batchEmbedContents:
        // { "requests": [ { "model": "...", "content": { "parts": [{ "text": "..." }] } }, ... ] }
        String jsonPayload = buildBatchPayload(texts);
        RequestBody body = RequestBody.create(jsonPayload, MediaType.parse("application/json"));

        for (int attempt = 0; attempt <= MAX_RETRIES; attempt++) {
            Request request = new Request.Builder()
                    .url(url)
                    .post(body)
                    .build();

            try (Response response = client.newCall(request).execute()) {
                if (response.isSuccessful()) {
                    JsonNode rootResponse = objectMapper.readTree(response.body().string());
                    JsonNode embeddingsArray = rootResponse.path("embeddings");

                    if (embeddingsArray.isArray() && embeddingsArray.size() == texts.size()) {
                        List<double[]> vectors = new ArrayList<>();
                        for (JsonNode embeddingNode : embeddingsArray) {
                            JsonNode valuesNode = embeddingNode.path("values");
                            double[] vector = new double[valuesNode.size()];
                            for (int i = 0; i < valuesNode.size(); i++) {
                                vector[i] = valuesNode.get(i).asDouble();
                            }
                            vectors.add(vector);
                        }
                        return vectors;
                    }

                    log.error("Batch embedding response size mismatch: expected={}, got={}",
                            texts.size(), embeddingsArray.size());
                    throw new RuntimeException("Batch embedding response size mismatch");
                }

                String errorBody = response.body() != null ? response.body().string() : "No body";
                int code = response.code();

                if ((code == 429 || code >= 500) && attempt < MAX_RETRIES) {
                    long waitMs = (attempt + 1) * 5000L;
                    log.warn("Batch Embedding API error (HTTP {}), retry {}/{} after {}ms",
                            code, attempt + 1, MAX_RETRIES, waitMs);
                    Thread.sleep(waitMs);
                    continue;
                }

                log.error("Batch Embedding API error: HTTP {} - {}", code, errorBody);
                throw new RuntimeException("Failed batch embedding: HTTP " + code);

            } catch (IOException e) {
                if (attempt < MAX_RETRIES) {
                    log.warn("Network error on batch embedding (attempt {}): {}", attempt + 1, e.getMessage());
                    try { Thread.sleep((attempt + 1) * 5000L); } catch (InterruptedException ie) { Thread.currentThread().interrupt(); }
                    continue;
                }
                throw new RuntimeException("Network error calling batch embedding API", e);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new RuntimeException("Batch embedding interrupted", e);
            }
        }

        throw new RuntimeException("Batch embedding failed after all retries");
    }

    /**
     * Build JSON payload cho batchEmbedContents API
     */
    private String buildBatchPayload(List<String> texts) {
        try {
            ObjectNode root = objectMapper.createObjectNode();
            ArrayNode requestsArray = root.putArray("requests");

            for (String text : texts) {
                String safeText = truncateSmartly(text != null ? text : "", MAX_TEXT_LENGTH);

                ObjectNode reqNode = requestsArray.addObject();
                reqNode.put("model", geminiEmbeddingModel);

                ObjectNode contentNode = reqNode.putObject("content");
                ObjectNode partNode = contentNode.putArray("parts").addObject();
                partNode.put("text", safeText);
            }

            return objectMapper.writeValueAsString(root);
        } catch (Exception e) {
            throw new RuntimeException("Failed to build batch embedding payload", e);
        }
    }

    /**
     * Compute Cosine Similarity between 2 vectors
     * @return 0.0 to 1.0
     */
    @Override
    public double cosineSimilarity(double[] vectorA, double[] vectorB) {
        if (vectorA == null || vectorB == null || vectorA.length != vectorB.length || vectorA.length == 0) {
            return 0.0;
        }

        double dotProduct = 0.0;
        double normA = 0.0;
        double normB = 0.0;

        for (int i = 0; i < vectorA.length; i++) {
            dotProduct += vectorA[i] * vectorB[i];
            normA += vectorA[i] * vectorA[i];
            normB += vectorB[i] * vectorB[i];
        }

        if (normA == 0.0 || normB == 0.0) return 0.0;

        double similarity = dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
        return Math.max(0.0, Math.min(1.0, similarity));
    }

    /**
     * Helper to build JD text for embedding
     */
    @Override
    public String buildJdText(String title, String description, String criteriaJson) {
        StringBuilder sb = new StringBuilder();
        sb.append("Job Title: ").append(title).append("\n\n");
        sb.append("Description: \n").append(description).append("\n\n");

        if (criteriaJson != null && !criteriaJson.isBlank()) {
            try {
                JsonNode criteriaNode = objectMapper.readTree(criteriaJson);

                sb.append("Required Skills: \n");
                JsonNode required = criteriaNode.path("requiredSkills");
                if (required.isArray()) {
                    required.forEach(node -> sb.append("- ").append(node.asText()).append("\n"));
                }

                sb.append("\nNice to have Skills: \n");
                JsonNode nice = criteriaNode.path("niceToHaveSkills");
                if (nice.isArray()) {
                    nice.forEach(node -> sb.append("- ").append(node.asText()).append("\n"));
                }
            } catch (Exception e) {
                log.warn("Failed to parse criteria for JD text embedding");
            }
        }

        return sb.toString();
    }

    /**
     * Truncate text without cutting mid-sentence
     */
    private String truncateSmartly(String text, int maxLength) {
        if (text.length() <= maxLength) return text;

        String truncated = text.substring(0, maxLength);
        // TÃ¬m vá»‹ trÃ­ dáº¥u cháº¥m cuá»‘i cÃ¹ng Ä‘á»ƒ khÃ´ng cáº¯t giá»¯a cÃ¢u
        int lastPeriod = truncated.lastIndexOf('.');
        int lastNewline = truncated.lastIndexOf('\n');
        int cutPoint = Math.max(lastPeriod, lastNewline);

        if (cutPoint > maxLength * 0.7) {
            return truncated.substring(0, cutPoint + 1);
        }
        return truncated;
    }
}
