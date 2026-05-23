import React, { useState, useCallback } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { MdArrowBack, MdCloudUpload, MdCheckCircle, MdError, MdDescription } from 'react-icons/md'
import { SiGoogledrive } from 'react-icons/si' // Icon Google Drive
import toast from 'react-hot-toast'
import batchApi from '../api/batchApi'
import { useGoogleDrivePicker } from '../hooks/useGoogleDrivePicker' // Import hook Google Drive

export default function UploadPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [files, setFiles] = useState([])
  const [isDragging, setIsDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState(null)

  // Gọi hook quản lý Google Drive
  // Truyền hàm handleFiles vào để khi chọn xong file, nó tự nhảy vào Queue hiện tại
  const { openDrivePicker, isDriveLoading, isApiReady } = useGoogleDrivePicker(
    (downloadedFiles) => handleFiles(downloadedFiles)
  )

  const handleDrag = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') setIsDragging(true)
    else if (e.type === 'dragleave') setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(Array.from(e.dataTransfer.files))
    }
  }, [])

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(Array.from(e.target.files))
    }
  }

  const handleFiles = (newFiles) => {
    // Basic filter for PDF/DOCX
    const validTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/msword']
    const valid = newFiles.filter(f => validTypes.includes(f.type))

    if (valid.length < newFiles.length) {
      toast.error('Một số tệp bị từ chối. Chỉ hỗ trợ định dạng PDF và DOCX.')
    }

    // Convert to mock progress state
    const filesWithState = valid.map(file => ({
      file,
      name: file.name,
      size: (file.size / 1024 / 1024).toFixed(2), // MB
      status: 'pending' // pending, uploading, success, error
    }))

    setFiles(prev => [...prev, ...filesWithState])
  }

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index))
  }

  const startUpload = async () => {
    if (files.length === 0) return
    setUploading(true)

    try {
      setUploadStatus("Đang khởi tạo Batch...");
      // 1. Create Batch
      const batchRes = await batchApi.createBatch(id)
      const batchId = batchRes.data.batchId

      setUploadStatus("Đang upload CV lên server...");
      // 2. Upload Files
      const rawFiles = files.map(f => f.file)
      await batchApi.uploadFiles(batchId, rawFiles)

      setFiles(prev => prev.map(f => ({ ...f, status: 'success' })))

      // Start AI Processing
      setUploadStatus("Đang khởi động AI Pipeline...");
      await batchApi.startProcessing(batchId);

      // Polling for progress
      let isDone = false;
      while (!isDone) {
        await new Promise(resolve => setTimeout(resolve, 2000)); // 2s polling
        const statusRes = await batchApi.getBatchStatus(batchId);
        const { status, progressMessage } = statusRes.data;
        
        if (progressMessage) {
          setUploadStatus(progressMessage);
        }

        if (status === 'DONE') {
          isDone = true;
          toast.success("Xử lý AI hoàn tất!");
          navigate(`/jobs/${id}/results`);
        } else if (status === 'FAILED') {
          isDone = true;
          toast.error("Quá trình xử lý bị lỗi: " + progressMessage);
        }
      }

    } catch (err) {
      console.error(err)
      toast.error(err.response?.data?.message || 'Tải lên thất bại')
      setFiles(prev => prev.map(f => f.status === 'pending' ? { ...f, status: 'error' } : f))
    } finally {
      setUploading(false)
      setUploadStatus(null)
    }
  }

  return (
    <div className="p-8 max-w-7xl mx-auto w-full">
      <div className="mb-8">
        <Link to={`/jobs/${id}`} className="flex items-center gap-2 text-[#137fec] mb-4 hover:underline font-semibold w-max">
          <MdArrowBack /> Quay lại Chi tiết
        </Link>
        <h1 className="text-3xl font-black tracking-tight mb-2 text-slate-900 dark:text-white">Tải lên CV</h1>
        <p className="text-slate-500 dark:text-slate-400 font-medium max-w-2xl">
          Kéo và thả CV vào khu vực bên dưới. AI sẽ tự động trích xuất văn bản, phân tích kỹ năng và xếp hạng dựa trên yêu cầu công việc.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        <div className="flex-[2]">
          {/* Dropzone */}
          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            className={`border-3 border-dashed rounded-3xl p-12 text-center transition-all bg-white dark:bg-slate-900 flex flex-col items-center justify-center min-h-[400px] ${isDragging
              ? 'border-[#137fec] bg-blue-50/50 dark:bg-blue-900/10 scale-[1.02]'
              : 'border-slate-300 dark:border-slate-700 hover:border-[#137fec]'
              }`}
          >
            <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-6 transition-colors ${isDragging ? 'bg-[#137fec] text-white shadow-lg shadow-blue-500/30' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
              }`}>
              <MdCloudUpload size={40} />
            </div>

            <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-2">
              Kéo & Thả CV vào đây
            </h3>
            <p className="text-slate-500 font-medium mb-8">
              Hỗ trợ file .PDF và .DOCX tối đa 10MB mỗi file
            </p>

            <label className="px-8 py-3.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold rounded-xl shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer">
              Chọn File
              <input type="file" multiple accept=".pdf,.docx,.doc" className="hidden" onChange={handleFileInput} />
            </label>
          </div>
        </div>

        {/* Queue panel */}
        <div className="flex-1 flex flex-col">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex-1 max-h-[600px] flex flex-col">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                Danh sách
                <span className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs px-2 py-0.5 rounded-full font-bold">
                  {files.length}
                </span>
              </h3>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={openDrivePicker}
                  disabled={isDriveLoading || !isApiReady}
                  title="Lấy CV từ Google Drive"
                  className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-600 font-bold text-xs rounded-lg hover:bg-blue-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed border border-blue-200"
                >
                  {isDriveLoading ? (
                    <span className="animate-spin text-sm">&#8635;</span>
                  ) : (
                    <SiGoogledrive size={14} className="text-blue-500" />
                  )}
                  Lấy từ Drive
                </button>
                {files.length > 0 && (
                  <button onClick={() => setFiles([])} disabled={uploading} className="text-xs font-bold text-red-500 hover:text-red-600">
                    Clear All
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
              {files.length === 0 ? (
                <div className="h-full flex items-center justify-center flex-col text-slate-400">
                  <MdDescription size={48} className="mb-2 opacity-20" />
                  <p className="text-sm font-medium">Chưa có tệp nào trong danh sách</p>
                </div>
              ) : (
                files.map((file, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 rounded-xl relative group">
                    <div className="w-10 h-10 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-red-500 shrink-0">
                      <MdDescription size={24} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{file.name}</p>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-[10px] font-medium text-slate-500">{file.size} MB</span>
                        {file.status === 'success' && <span className="text-[10px] font-bold text-emerald-500 flex items-center gap-1"><MdCheckCircle /> Done</span>}
                        {file.status === 'error' && <span className="text-[10px] font-bold text-red-500 flex items-center gap-1"><MdError /> Failed</span>}
                      </div>
                    </div>
                    {file.status === 'pending' && !uploading && (
                      <button onClick={() => removeFile(idx)} className="absolute -right-2 -top-2 w-6 h-6 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-full flex items-center justify-center text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                        &times;
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
            
            <div className="pt-6 mt-6 border-t border-slate-100 dark:border-slate-800 space-y-4">
              <button
                onClick={startUpload}
                disabled={files.length === 0 || uploading}
                className={`w-full py-4 text-white font-black rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 disabled:cursor-not-allowed
                  ${uploading ? 'bg-amber-500 shadow-amber-500/30 hover:bg-amber-600' : 'bg-[#137fec] shadow-blue-500/30 hover:bg-blue-600 disabled:opacity-50 disabled:shadow-none'}`}
              >
                {uploading ? (
                  <span className="flex items-center gap-2">
                    <span className="animate-spin text-xl">&#8635;</span>
                    {uploadStatus || 'Đang xử lý...'}
                  </span>
                ) : (
                  <span className="flex items-center gap-2"><MdCloudUpload size={20} /> Process {files.length} Candidates</span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
