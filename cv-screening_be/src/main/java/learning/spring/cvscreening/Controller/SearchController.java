package learning.spring.cvscreening.controller;

import learning.spring.cvscreening.payload.GlobalSearchDTO;
import learning.spring.cvscreening.service.interfaces.SearchService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@PreAuthorize("hasRole('ADMIN') or hasRole('HR') or hasRole('SUPER_ADMIN')")
public class SearchController {

    @Autowired
    private SearchService searchService;

    @GetMapping("/search")
    public ResponseEntity<GlobalSearchDTO> globalSearch(
            @RequestParam String q,
            @RequestParam(defaultValue = "5") int limit) {

        if (q == null || q.trim().length() < 2) {
            return new ResponseEntity<>(new GlobalSearchDTO(), HttpStatus.OK);
        }

        GlobalSearchDTO result = searchService.globalSearch(q.trim(), limit);
        return new ResponseEntity<>(result, HttpStatus.OK);
    }
}
