import { useState, useEffect, useCallback, useRef } from 'react';
import { GOOGLE_DRIVE_CONFIG } from '../config/driveConfig';
import toast from 'react-hot-toast';

// Hook này chịu trách nhiệm: (1) Nạp Google Scripts, (2) Đăng nhập OAuth, (3) Mở Picker, (4) Tải file về
export function useGoogleDrivePicker(onFilesSelected) {
  const [isApiReady, setIsApiReady] = useState(false);
  const [isDriveLoading, setIsDriveLoading] = useState(false); // Trạng thái show loading icon trên nút
  const [tokenClient, setTokenClient] = useState(null);

  // ★ QUAN TRỌNG: Dùng useRef thay vì useState để lưu access token
  // Lý do: Khi Google Picker gọi callback (pickerCallback), nó nằm trong một closure cũ.
  // useState sẽ bị "đóng băng" giá trị cũ (null) trong closure đó.
  // useRef thì LUÔN trả về giá trị MỚI NHẤT vì nó lưu theo reference, không bị closure ảnh hưởng.
  const accessTokenRef = useRef(null);

  // Lưu ref của hàm onFilesSelected để tránh lỗi closure tương tự
  const onFilesSelectedRef = useRef(onFilesSelected);
  onFilesSelectedRef.current = onFilesSelected;

  // 1. NẠP CÁC THƯ VIỆN CỦA GOOGLE KHI HOOK ĐƯỢC LOAD
  useEffect(() => {
    let gapiScriptLoaded = false;
    let gsiScriptLoaded = false;

    // Hàm kiểm tra xem cả 2 script đã load xong chưa
    const checkReady = () => {
      if (gapiScriptLoaded && gsiScriptLoaded) {
        setIsApiReady(true);
      }
    };

    // Nạp thư viện GAPI (Google API Client Library) để dùng Picker
    const loadGapi = () => {
      const script = document.createElement('script');
      script.src = 'https://apis.google.com/js/api.js';
      script.async = true;
      script.defer = true;
      script.onload = () => {
        window.gapi.load('client:picker', () => {
          gapiScriptLoaded = true;
          checkReady();
        });
      };
      document.body.appendChild(script);
    };

    // Nạp thư viện GSI (Google Identity Services) để dùng OAuth 2.0 (lấy token)
    const loadGsi = () => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => {
        // Khởi tạo đối tượng yêu cầu Token từ Google
        const client = window.google.accounts.oauth2.initTokenClient({
          client_id: GOOGLE_DRIVE_CONFIG.CLIENT_ID,
          // BẮT BUỘC: Phải xin quyền drive.readonly thì mới tải được file về
          scope: 'https://www.googleapis.com/auth/drive.readonly',
          callback: (response) => {
            if (response.error !== undefined) {
              toast.error('Lỗi đăng nhập Google Drive: ' + response.error);
              setIsDriveLoading(false);
              return;
            }
            // Đăng nhập thành công → Lưu token vào Ref (không dùng setState)
            accessTokenRef.current = response.access_token;
            // Mở Picker ngay sau khi có token
            createPicker(response.access_token);
          },
        });
        setTokenClient(client);
        gsiScriptLoaded = true;
        checkReady();
      };
      document.body.appendChild(script);
    };

    loadGapi();
    loadGsi();
  }, []);

  // 2. HÀM TẠO VÀ HIỂN THỊ GIAO DIỆN CHỌN FILE (PICKER) CỦA GOOGLE
  const createPicker = (oauthToken) => {
    // Cấu hình chế độ xem (View) - Chỉ hiển thị Docs (Bao gồm PDF, Word)
    const view = new window.google.picker.DocsView(window.google.picker.ViewId.DOCS);

    // Chỉ cho phép chọn file PDF hoặc DOC/DOCX
    view.setMimeTypes('application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document');

    const picker = new window.google.picker.PickerBuilder()
      .addView(view)
      // Bật tính năng CHỌN NHIỀU FILE (User có thể giữ Shift hoặc Ctrl để chọn nhiều file)
      .enableFeature(window.google.picker.Feature.MULTISELECT_ENABLED)
      // Ẩn thanh chọn menu bên trái cho giao diện gọn gàng
      .enableFeature(window.google.picker.Feature.NAV_HIDDEN)
      .setOAuthToken(oauthToken)
      .setDeveloperKey(GOOGLE_DRIVE_CONFIG.API_KEY)
      .setAppId(GOOGLE_DRIVE_CONFIG.APP_ID)
      .setCallback(pickerCallback)
      .setTitle('Chọn CV từ Google Drive (PDF, DOCX)')
      .build();

    // Hiển thị Picker
    picker.setVisible(true);
  };

  // 3. HÀM CALLBACK NHẬN KẾT QUẢ SAU KHI USER CHỌN FILE XONG
  const pickerCallback = async (data) => {
    // Nếu user bấm Cancel (đóng cửa sổ)
    if (data.action === window.google.picker.Action.CANCEL) {
      setIsDriveLoading(false);
      return;
    }

    // Nếu user bấm Select (đã chọn file)
    if (data.action === window.google.picker.Action.PICKED) {
      const docs = data.docs; // Danh sách các file được chọn
      toast.success(`Đang tải ${docs.length} file từ Google Drive...`);

      // ★ Lấy token từ Ref (luôn là giá trị mới nhất, không bị closure đóng băng)
      const token = accessTokenRef.current;

      if (!token) {
        toast.error('Phiên đăng nhập hết hạn. Vui lòng thử lại.');
        setIsDriveLoading(false);
        return;
      }

      try {
        const downloadedFiles = [];

        // Vòng lặp tải từng file về
        for (const doc of docs) {
          const fileId = doc.id;
          const fileName = doc.name;
          const mimeType = doc.mimeType;

          // GỌI API ĐỂ TẢI FILE:
          // Dùng XMLHttpRequest thay vì fetch() vì XHR xử lý CORS + binary blob
          // tốt hơn khi giao tiếp với Google Drive API từ localhost
          const blob = await new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('GET', `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`);
            xhr.setRequestHeader('Authorization', `Bearer ${token}`);
            xhr.responseType = 'blob'; // Nhận dữ liệu dạng binary (PDF, DOCX)
            xhr.onload = () => {
              if (xhr.status === 200) {
                resolve(xhr.response);
              } else {
                reject({ status: xhr.status, fileName });
              }
            };
            xhr.onerror = () => reject({ status: 0, fileName });
            xhr.send();
          }).catch((err) => {
            console.error(`Lỗi tải file ${err.fileName}`, err);
            if (err.status === 401) {
              toast.error(`❌ Phiên đăng nhập hết hạn. Vui lòng thử lại.`);
            } else if (err.status === 403) {
              toast.error(`❌ Google Drive API chưa được bật trên Cloud Console.`);
            } else {
              toast.error(`Không thể tải file: ${err.fileName} - Lỗi ${err.status}`);
            }
            return null;
          });
          
          // Nếu tải lỗi thì bỏ qua file này
          if (!blob) continue;

          // Chuyển Blob thành đối tượng File của Javascript (để khớp với input type="file" thông thường)
          const file = new File([blob], fileName, { type: mimeType });
          downloadedFiles.push(file);
        }

        // Chuyển toàn bộ danh sách file đã tải thành công cho UploadPage.jsx xử lý tiếp
        if (downloadedFiles.length > 0) {
          onFilesSelectedRef.current(downloadedFiles);
          toast.success(`Đã thêm ${downloadedFiles.length} file từ Drive thành công!`);
        }

      } catch (error) {
        console.error('Lỗi khi tải file từ Drive:', error);
        toast.error('Có lỗi xảy ra khi tải file từ Google Drive');
      } finally {
        setIsDriveLoading(false); // Tắt trạng thái loading
      }
    }
  };

  // 4. HÀM CHÍNH ĐỂ GỌI KHI USER BẤM NÚT "Lấy từ Drive"
  const openDrivePicker = useCallback(() => {
    // Nếu chưa cấu hình Client ID (người dùng chưa thiết lập Google Cloud)
    if (GOOGLE_DRIVE_CONFIG.CLIENT_ID === 'YOUR_CLIENT_ID_HERE') {
      toast.error('Vui lòng cấu hình Google Cloud Credentials trong file driveConfig.js', { duration: 5000 });
      return;
    }

    if (!isApiReady) {
      toast.error('Đang tải thư viện Google. Vui lòng thử lại sau vài giây.');
      return;
    }

    setIsDriveLoading(true);

    // Nếu đã có token và vẫn còn hạn, mở picker luôn
    if (accessTokenRef.current) {
      createPicker(accessTokenRef.current);
    } else {
      // Nếu chưa có, yêu cầu token mới (sẽ hiện popup để user đăng nhập Google)
      tokenClient.requestAccessToken({ prompt: 'consent' });
    }
  }, [isApiReady, tokenClient]);

  return {
    openDrivePicker,
    isDriveLoading,
    isApiReady
  };
}
