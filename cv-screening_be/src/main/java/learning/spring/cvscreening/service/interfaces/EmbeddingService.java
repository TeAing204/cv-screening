package learning.spring.cvscreening.service.interfaces;

import java.util.List;

public interface EmbeddingService {
    double[] embed(String text);
    List<double[]> batchEmbed(List<String> texts);
    double cosineSimilarity(double[] vectorA, double[] vectorB);
    String buildJdText(String title, String description, String criteriaJson);
}
