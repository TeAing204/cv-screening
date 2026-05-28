package learning.spring.cvscreening.util;

import org.jfree.chart.ChartFactory;
import org.jfree.chart.JFreeChart;
import org.jfree.chart.labels.StandardPieSectionLabelGenerator;
import org.jfree.chart.plot.CategoryPlot;
import org.jfree.chart.plot.PiePlot;
import org.jfree.chart.plot.PlotOrientation;
import org.jfree.chart.renderer.category.BarRenderer;
import org.jfree.chart.renderer.category.StandardBarPainter;
import org.jfree.chart.title.LegendTitle;
import org.jfree.data.category.DefaultCategoryDataset;
import org.jfree.data.general.DefaultPieDataset;

import java.awt.*;
import java.awt.image.BufferedImage;
import java.text.DecimalFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Tạo biểu đồ JFreeChart cho báo cáo PDF xuất ứng viên.
 */
public class ChartExportHelper {

    private static final Color COLOR_BLUE    = new Color(59, 130, 246);
    private static final Color COLOR_EMERALD = new Color(16, 185, 129);
    private static final Color COLOR_AMBER   = new Color(245, 158, 11);
    private static final Color COLOR_RED     = new Color(239, 68, 68);
    private static final Color COLOR_PURPLE  = new Color(139, 92, 246);
    private static final Color COLOR_INDIGO  = new Color(99, 102, 241);
    private static final Color COLOR_CYAN    = new Color(6, 182, 212);

    private static final Color BG_WHITE = Color.WHITE;
    private static final Color TEXT_DARK = new Color(30, 41, 59);
    private static final Color GRID_COLOR = new Color(241, 245, 249);

    /**
     * Biểu đồ cột: Phân bố điểm số (5 nhóm)
     */
    public static BufferedImage createScoreDistributionChart(List<Double> totalScores, int width, int height) {
        int[] buckets = new int[5];
        String[] labels = {"0-20", "20-40", "40-60", "60-80", "80-100"};
        // Sử dụng một màu chuyên nghiệp duy nhất (Xám đậm/Xanh than) thay vì nhiều màu sặc sỡ
        Color professionalColor = new Color(71, 85, 105); 

        for (Double score : totalScores) {
            double s = score != null ? score : 0;
            if (s < 20) buckets[0]++;
            else if (s < 40) buckets[1]++;
            else if (s < 60) buckets[2]++;
            else if (s < 80) buckets[3]++;
            else buckets[4]++;
        }

        DefaultCategoryDataset dataset = new DefaultCategoryDataset();
        for (int i = 0; i < 5; i++) {
            dataset.addValue(buckets[i], "Ứng viên", labels[i]);
        }

        JFreeChart chart = ChartFactory.createBarChart(
                "Phân bố điểm AI của ứng viên", // Tiêu đề biểu đồ
                "Khoảng điểm",                 // Trục X
                "Số lượng",                    // Trục Y
                dataset, PlotOrientation.VERTICAL, false, false, false);

        chart.setBackgroundPaint(BG_WHITE);
        chart.setPadding(new org.jfree.chart.ui.RectangleInsets(10, 10, 10, 10));

        // Tăng font chữ tiêu đề
        chart.getTitle().setFont(new Font("Times New Roman", Font.BOLD, 22));
        chart.getTitle().setPaint(Color.BLACK);

        CategoryPlot plot = chart.getCategoryPlot();
        plot.setBackgroundPaint(BG_WHITE);
        plot.setOutlinePaint(null);
        plot.setRangeGridlinePaint(Color.LIGHT_GRAY);
        plot.setDomainGridlinesVisible(false);

        // Tăng font chữ trục tọa độ để nét hơn khi render phân giải cao
        Font axisLabelFont = new Font("Times New Roman", Font.BOLD, 16);
        Font tickLabelFont = new Font("Times New Roman", Font.PLAIN, 14);
        
        plot.getDomainAxis().setLabelFont(axisLabelFont);
        plot.getDomainAxis().setTickLabelFont(tickLabelFont);
        plot.getDomainAxis().setTickLabelPaint(Color.BLACK);
        
        plot.getRangeAxis().setLabelFont(axisLabelFont);
        plot.getRangeAxis().setTickLabelFont(tickLabelFont);
        plot.getRangeAxis().setTickLabelPaint(Color.BLACK);

        BarRenderer renderer = (BarRenderer) plot.getRenderer();
        renderer.setDrawBarOutline(false);
        renderer.setShadowVisible(false);
        renderer.setBarPainter(new StandardBarPainter());
        renderer.setMaximumBarWidth(0.15);
        renderer.setSeriesPaint(0, professionalColor);

        return chart.createBufferedImage(width, height);
    }

    /**
     * Biểu đồ tròn: Tỷ lệ trạng thái
     */
    public static BufferedImage createStatusPieChart(Map<String, Long> statusCounts, int width, int height) {
        DefaultPieDataset dataset = new DefaultPieDataset();

        Map<String, String> labelMap = new LinkedHashMap<>();
        labelMap.put("PASSED", "\u0110\u1ea1t");
        labelMap.put("FAILED", "Kh\u00f4ng \u0111\u1ea1t");
        labelMap.put("TO_REVIEW", "Ch\u1edd x\u00e9t");

        Map<String, Color> colorMap = new LinkedHashMap<>();
        colorMap.put("\u0110\u1ea1t", COLOR_EMERALD);
        colorMap.put("Kh\u00f4ng \u0111\u1ea1t", COLOR_RED);
        colorMap.put("Ch\u1edd x\u00e9t", COLOR_AMBER);

        for (Map.Entry<String, String> entry : labelMap.entrySet()) {
            Long count = statusCounts.getOrDefault(entry.getKey(), 0L);
            if (count > 0) {
                dataset.setValue(entry.getValue(), count);
            }
        }

        JFreeChart chart = ChartFactory.createPieChart(null, dataset, true, false, false);
        stylePieChart(chart, colorMap);
        return chart.createBufferedImage(width, height);
    }

    /**
     * Biểu đồ tròn: Phân bố Recommendation từ AI
     */
    public static BufferedImage createRecommendationPieChart(Map<String, Long> recCounts, int width, int height) {
        DefaultPieDataset dataset = new DefaultPieDataset();

        Map<String, String> labelMap = new LinkedHashMap<>();
        labelMap.put("STRONG_YES", "R\u1ea5t ph\u00f9 h\u1ee3p");
        labelMap.put("YES", "Ph\u00f9 h\u1ee3p");
        labelMap.put("MAYBE", "C\u1ea7n xem x\u00e9t");
        labelMap.put("NO", "Kh\u00f4ng ph\u00f9 h\u1ee3p");
        labelMap.put("STRONG_NO", "Ho\u00e0n to\u00e0n kh\u00f4ng");

        Map<String, Color> colorMap = new LinkedHashMap<>();
        colorMap.put("R\u1ea5t ph\u00f9 h\u1ee3p", COLOR_EMERALD);
        colorMap.put("Ph\u00f9 h\u1ee3p", COLOR_BLUE);
        colorMap.put("C\u1ea7n xem x\u00e9t", COLOR_AMBER);
        colorMap.put("Kh\u00f4ng ph\u00f9 h\u1ee3p", COLOR_RED);
        colorMap.put("Ho\u00e0n to\u00e0n kh\u00f4ng", COLOR_PURPLE);

        for (Map.Entry<String, String> entry : labelMap.entrySet()) {
            Long count = recCounts.getOrDefault(entry.getKey(), 0L);
            if (count > 0) {
                dataset.setValue(entry.getValue(), count);
            }
        }

        JFreeChart chart = ChartFactory.createPieChart(null, dataset, true, false, false);
        stylePieChart(chart, colorMap);
        return chart.createBufferedImage(width, height);
    }

    private static void stylePieChart(JFreeChart chart, Map<String, Color> colorMap) {
        chart.setBackgroundPaint(BG_WHITE);

        PiePlot plot = (PiePlot) chart.getPlot();
        plot.setBackgroundPaint(BG_WHITE);
        plot.setOutlinePaint(null);
        plot.setShadowPaint(null);
        plot.setCircular(true);

        Font labelFont = new Font("SansSerif", Font.PLAIN, 10);
        plot.setLabelFont(labelFont);
        plot.setLabelBackgroundPaint(new Color(255, 255, 255, 220));
        plot.setLabelShadowPaint(null);
        plot.setLabelOutlinePaint(null);
        plot.setLabelPadding(new org.jfree.chart.ui.RectangleInsets(2, 6, 2, 6));
        plot.setLabelGenerator(new StandardPieSectionLabelGenerator("{0}: {1} ({2})",
                new DecimalFormat("0"), new DecimalFormat("0%")));

        for (Map.Entry<String, Color> entry : colorMap.entrySet()) {
            plot.setSectionPaint(entry.getKey(), entry.getValue());
        }

        LegendTitle legend = chart.getLegend();
        if (legend != null) {
            legend.setItemFont(labelFont);
            legend.setBackgroundPaint(BG_WHITE);
        }
    }
}
