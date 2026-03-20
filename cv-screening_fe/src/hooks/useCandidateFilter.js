import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";

const useCandidateFilter = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const params = useMemo(() => {
    const p = {};
    // pageNumber (Spring Boot bắt đầu từ 0)
    const currentPage = searchParams.get("pageNumber")
      ? Number(searchParams.get("pageNumber"))
      : 1;
    p.pageNumber = currentPage - 1;

    // pageSize
    p.pageSize = searchParams.get("pageSize")
      ? Number(searchParams.get("pageSize"))
      : 10;

    // sort
    p.sortBy = searchParams.get("sortBy") || "createdAt";
    p.sortOrder = searchParams.get("sortOrder") || "desc";

    // filter
    if (searchParams.get("search")) {
      p.search = searchParams.get("search");
    }
    if (searchParams.get("status")) {
      p.status = searchParams.get("status");
    }
    
    // Ánh xạ mức độ phù hợp (matchLevel) sang minScore và maxScore tương ứng
    const matchLevel = searchParams.get("matchLevel");
    if (matchLevel === "STRONG") {
      p.minScore = 75;
    } else if (matchLevel === "POTENTIAL") {
      p.minScore = 45;
      p.maxScore = 74.9;
    } else if (matchLevel === "WEAK") {
      p.maxScore = 44.9;
    }

    return p;
  }, [searchParams]);

  const updateFilters = (newFilters) => {
    const updatedParams = new URLSearchParams(searchParams);
    
    Object.keys(newFilters).forEach(key => {
      // Nếu giá trị rỗng hoặc null, xóa tham số đó khỏi URL
      if (newFilters[key] === null || newFilters[key] === undefined || newFilters[key] === "") {
        updatedParams.delete(key);
      } else {
        updatedParams.set(key, newFilters[key]);
      }
    });

    // Reset về trang 1 nếu các bộ lọc thay đổi (trừ khi thay đổi pageNumber rõ ràng)
    if (
      newFilters.search !== undefined || 
      newFilters.status !== undefined || 
      newFilters.matchLevel !== undefined || 
      newFilters.sortBy !== undefined || 
      newFilters.sortOrder !== undefined
    ) {
      if(newFilters.pageNumber === undefined) {
         updatedParams.set("pageNumber", "1");
      }
    }

    setSearchParams(updatedParams);
  };

  return { params, searchParams, updateFilters };
};

export default useCandidateFilter;
