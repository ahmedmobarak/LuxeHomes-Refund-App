import { useState } from 'react'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
const supabase = createClient(supabaseUrl, supabaseKey)

interface FormData {
  fullName: string
  email: string
  bookingReference: string
  bookingDate: string
  refundReason: string
  additionalDetails: string
  file: File | null
}

interface SubmissionSummary {
  fullName: string
  email: string
  bookingReference: string
  bookingDate: string
  refundReason: string
  additionalDetails: string
  fileName?: string
  submittedAt: string
}

export default function RefundForm() {
  const [darkMode, setDarkMode] = useState(false)
  const [formData, setFormData] = useState<FormData>({
    fullName: '',
    email: '',
    bookingReference: '',
    bookingDate: '',
    refundReason: '',
    additionalDetails: '',
    file: null,
  })

  const [submitted, setSubmitted] = useState(false)
  const [submissionSummary, setSubmissionSummary] = useState<SubmissionSummary | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const calculateDaysDifference = (date: string) => {
    const bookingDate = new Date(date)
    const today = new Date()
    const diffTime = Math.abs(today.getTime() - bookingDate.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays
  }

  const bookingDateValue = formData.bookingDate
  const daysDifference = bookingDateValue ? calculateDaysDifference(bookingDateValue) : 0
  const isOutsideWindow = daysDifference > 90

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFormData(prev => ({
        ...prev,
        file: e.target.files![0],
      }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    // Validation
    if (!formData.fullName || !formData.email || !formData.bookingReference || !formData.bookingDate || !formData.refundReason) {
      setError('Please fill in all required fields')
      setLoading(false)
      return
    }

    try {
      let fileUrl = ''

      // Upload file if provided
      if (formData.file) {
        try {
          const fileName = `${Date.now()}-${formData.file.name}`
          const { data, error: uploadError } = await supabase.storage
            .from('refund-uploads')
            .upload(fileName, formData.file)

          if (uploadError) {
            console.warn('File upload failed:', uploadError.message)
            // Continue without file upload
          } else {
            // Get public URL
            const { data: urlData } = supabase.storage
              .from('refund-uploads')
              .getPublicUrl(fileName)

            fileUrl = urlData.publicUrl
          }
        } catch (uploadErr) {
          console.warn('File upload error:', uploadErr)
          // Continue without file upload
        }
      }

      // Submit to API
      const response = await fetch('/api/submit-refund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: formData.fullName,
          email: formData.email,
          bookingReference: formData.bookingReference,
          bookingDate: formData.bookingDate,
          refundReason: formData.refundReason,
          additionalDetails: formData.additionalDetails,
          fileUrl,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to submit form')
      }

      // Show success with summary
      const submittedDate = new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })

      setSubmissionSummary({
        fullName: formData.fullName,
        email: formData.email,
        bookingReference: formData.bookingReference,
        bookingDate: new Date(formData.bookingDate).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }),
        refundReason: formData.refundReason,
        additionalDetails: formData.additionalDetails,
        fileName: formData.file?.name,
        submittedAt: submittedDate,
      })

      setSubmitted(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setFormData({
      fullName: '',
      email: '',
      bookingReference: '',
      bookingDate: '',
      refundReason: '',
      additionalDetails: '',
      file: null,
    })
    setSubmitted(false)
    setSubmissionSummary(null)
    setError('')
  }

  if (submitted && submissionSummary) {
    return (
      <div className={`min-h-screen py-8 px-4 ${darkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-50 to-indigo-100'}`}>
        <div className="max-w-2xl mx-auto">
          <div className={`rounded-lg shadow-lg p-8 ${darkMode ? 'bg-gray-800' : 'bg-white'}`}>
            <div className="flex justify-end mb-4">
              <button
                onClick={() => setDarkMode(!darkMode)}
                className={`p-2 rounded-lg transition ${darkMode ? 'bg-gray-700 hover:bg-gray-600 text-yellow-300' : 'bg-gray-200 hover:bg-gray-300 text-gray-700'}`}
                title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {darkMode ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                  </svg>
                )}
              </button>
            </div>
            <div className="text-center mb-6">
              <div className={`inline-flex items-center justify-center w-12 h-12 rounded-full mb-4 ${darkMode ? 'bg-green-900/30' : 'bg-green-100'}`}>
                <svg className={`w-6 h-6 ${darkMode ? 'text-green-400' : 'text-green-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h1 className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Refund Request Submitted</h1>
              <p className={darkMode ? 'text-gray-300 mt-2' : 'text-gray-600 mt-2'}>Your request has been received and is under review</p>
            </div>

            <div className={`rounded-lg p-6 mb-6 ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
              <h2 className={`text-xl font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Submission Summary</h2>
              
              <div className="space-y-3 text-sm">
                <div className={`flex justify-between border-b pb-2 ${darkMode ? 'border-gray-600' : ''}`}>
                  <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Full Name:</span>
                  <span className={`font-medium ${darkMode ? 'text-white' : 'text-gray-900'}`}>{submissionSummary.fullName}</span>
                </div>
                <div className={`flex justify-between border-b pb-2 ${darkMode ? 'border-gray-600' : ''}`}>
                  <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Email:</span>
                  <span className={`font-medium ${darkMode ? 'text-white' : 'text-gray-900'}`}>{submissionSummary.email}</span>
                </div>
                <div className={`flex justify-between border-b pb-2 ${darkMode ? 'border-gray-600' : ''}`}>
                  <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Booking Reference:</span>
                  <span className={`font-medium ${darkMode ? 'text-white' : 'text-gray-900'}`}>{submissionSummary.bookingReference}</span>
                </div>
                <div className={`flex justify-between border-b pb-2 ${darkMode ? 'border-gray-600' : ''}`}>
                  <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Booking Date:</span>
                  <span className={`font-medium ${darkMode ? 'text-white' : 'text-gray-900'}`}>{submissionSummary.bookingDate}</span>
                </div>
                <div className={`flex justify-between border-b pb-2 ${darkMode ? 'border-gray-600' : ''}`}>
                  <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Refund Reason:</span>
                  <span className={`font-medium ${darkMode ? 'text-white' : 'text-gray-900'}`}>{submissionSummary.refundReason}</span>
                </div>
                {submissionSummary.additionalDetails && (
                  <div className={`border-b pb-2 ${darkMode ? 'border-gray-600' : ''}`}>
                    <span className={`block mb-1 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Additional Details:</span>
                    <span className={`font-medium block ${darkMode ? 'text-white' : 'text-gray-900'}`}>{submissionSummary.additionalDetails}</span>
                  </div>
                )}
                {submissionSummary.fileName && (
                  <div className={`flex justify-between border-b pb-2 ${darkMode ? 'border-gray-600' : ''}`}>
                    <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>File Uploaded:</span>
                    <span className={`font-medium ${darkMode ? 'text-white' : 'text-gray-900'}`}>{submissionSummary.fileName}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2">
                  <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Submitted At:</span>
                  <span className={`font-medium ${darkMode ? 'text-white' : 'text-gray-900'}`}>{submissionSummary.submittedAt}</span>
                </div>
              </div>
            </div>

            <p className={`mb-6 text-center ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
              We'll review your request and contact you at <strong>{submissionSummary.email}</strong> with an update within 5-7 business days.
            </p>

            <button
              onClick={handleReset}
              className={`w-full py-3 rounded-lg font-semibold transition ${darkMode ? 'bg-indigo-500 hover:bg-indigo-600 text-white' : 'bg-indigo-600 hover:bg-indigo-700 text-white'}`}
            >
              Submit Another Request
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`min-h-screen py-8 px-4 ${darkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-50 to-indigo-100'}`}>
      <div className="max-w-4xl mx-auto">
        <div className={`rounded-lg shadow-lg p-8 ${darkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className="flex items-center justify-between mb-2">
            <h1 className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Guest Refund Request</h1>
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`p-2 rounded-lg transition ${darkMode ? 'bg-gray-700 hover:bg-gray-600 text-yellow-300' : 'bg-gray-200 hover:bg-gray-300 text-gray-700'}`}
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {darkMode ? (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </button>
          </div>
          <p className={`mb-6 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>Please fill out the form below to request a refund</p>

          {error && (
            <div className={`border px-4 py-3 rounded-lg mb-6 ${darkMode ? 'bg-red-900/30 border-red-700 text-red-300' : 'bg-red-50 border-red-200 text-red-700'}`}>
              {error}
            </div>
          )}

          {isOutsideWindow && (
            <div className={`border-l-4 p-4 mb-6 ${darkMode ? 'bg-yellow-900/30 border-yellow-500' : 'bg-yellow-50 border-yellow-400'}`}>
              <div className="flex">
                <svg className={`w-5 h-5 mt-0.5 ${darkMode ? 'text-yellow-400' : 'text-yellow-400'}`} fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                <div className="ml-3">
                  <p className={`text-sm font-medium ${darkMode ? 'text-yellow-300' : 'text-yellow-800'}`}>
                    Your booking is outside the standard refund window. Your request will be reviewed on a case-by-case basis.
                  </p>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  Full Name *
                </label>
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleInputChange}
                  required
                  className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 ${darkMode ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' : 'border-gray-300'}`}
                  placeholder="John Doe"
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  Email *
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                  className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 ${darkMode ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' : 'border-gray-300'}`}
                  placeholder="john@example.com"
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  Booking Reference *
                </label>
                <input
                  type="text"
                  name="bookingReference"
                  value={formData.bookingReference}
                  onChange={handleInputChange}
                  required
                  className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 ${darkMode ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' : 'border-gray-300'}`}
                  placeholder="BK123456"
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  Booking Date *
                </label>
                <input
                  type="date"
                  name="bookingDate"
                  value={formData.bookingDate}
                  onChange={handleInputChange}
                  required
                  className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`}
                />
              </div>

              <div className="md:col-span-2">
                <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  Refund Reason *
                </label>
                <select
                  name="refundReason"
                  value={formData.refundReason}
                  onChange={handleInputChange}
                  required
                  className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`}
                >
                  <option value="">Select a reason</option>
                  <option value="Property Issue">Property Issue</option>
                  <option value="Booking Error">Booking Error</option>
                  <option value="Personal Reasons">Personal Reasons</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div>
              <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                Additional Details
              </label>
              <textarea
                name="additionalDetails"
                value={formData.additionalDetails}
                onChange={handleInputChange}
                rows={4}
                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none ${darkMode ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' : 'border-gray-300'}`}
                placeholder="Please provide any additional information about your refund request..."
              />
            </div>

            <div>
              <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                File Upload (Optional)
              </label>
              <div className="flex items-center justify-center w-full">
                <label className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer transition ${darkMode ? 'border-gray-600 bg-gray-700 hover:bg-gray-600' : 'border-gray-300 bg-gray-50 hover:bg-gray-100'}`}>
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <svg className={`w-8 h-8 mb-2 ${darkMode ? 'text-gray-400' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    <p className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      {formData.file ? formData.file.name : 'Click to upload or drag files'}
                    </p>
                  </div>
                  <input
                    type="file"
                    name="file"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={loading}
                className={`w-full py-3 rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed ${darkMode ? 'bg-indigo-500 hover:bg-indigo-600 text-white' : 'bg-indigo-600 hover:bg-indigo-700 text-white'}`}
              >
                {loading ? 'Submitting...' : 'Submit Refund Request'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
