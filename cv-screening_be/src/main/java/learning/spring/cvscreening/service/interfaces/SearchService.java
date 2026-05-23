package learning.spring.cvscreening.service.interfaces;

import learning.spring.cvscreening.payload.GlobalSearchDTO;

public interface SearchService {
    GlobalSearchDTO globalSearch(String keyword, int limit);
}
