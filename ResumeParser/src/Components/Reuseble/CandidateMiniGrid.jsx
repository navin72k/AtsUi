import React, { useEffect, useState } from 'react'
import axios from 'axios'
import serviceconf from '../../../ServierConfig/ServierConfig.json'

function CandidateGrid({ jobId, status, token, toast }) {
    const [candidates, setCandidates] = useState([])
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if (!jobId || !status) return

        setLoading(true)
        axios.get(serviceconf.api.baseURL + serviceconf.api.endpoints.GetJobAppByJbIdAndSt, {
            headers: { 'Authorization': `Bearer ${token}` },
            params: { jobid: jobId, status: status }
        })
        .then((res) => {
            const data = Array.isArray(res.data) ? res.data : [res.data]
            setCandidates(res.data ? data : [])
        })
        .catch((err) => {
            toast.error("Failed to load candidate list.")
            console.error(err)
        })
        .finally(() => {
            setLoading(false)
        })
    }, [jobId, status, token])

    if (!status) return <div className="p-4 text-center text-gray-400 bg-gray-50 rounded-xl border border-dashed">Select a recruitment stage step above to show active candidate profiles.</div>
    if (loading) return <div className="p-4 text-indigo-600 font-semibold animate-pulse text-center">Querying database pipeline records...</div>

    return (
        <div className="mt-6 border border-gray-200 rounded-lg overflow-hidden shadow-sm bg-white">
            <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                <h3 className="font-semibold text-gray-700 capitalize">Stage Pipeline Filter: {status}</h3>
            </div>
            {candidates.length === 0 ? (
                <div className="p-6 text-center text-gray-500">
                    No processing applicants available under this stage right now.
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 text-sm text-left">
                        <thead className="bg-gray-100 text-gray-600 font-medium">
                            <tr>
                                <th className="px-4 py-3">Applicant Name</th>
                                <th className="px-4 py-3">Email Address</th>
                                <th className="px-4 py-3">Date Applied</th>
                                <th className="px-4 py-3 text-center">Profile Link</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 text-gray-700">
                            {candidates.map((candidate, idx) => (
                                <tr key={candidate.id || idx} className="hover:bg-gray-50 transition">
                                    <td className="px-4 py-3 font-medium">{candidate.name || 'N/A'}</td>
                                    <td className="px-4 py-3">{candidate.email || 'N/A'}</td>
                                    <td className="px-4 py-3">{candidate.appliedDate || 'N/A'}</td>
                                    <td className="px-4 py-3 text-center">
                                        <button className="text-indigo-600 hover:text-indigo-900 font-semibold">
                                            Open Profile
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}

export default CandidateGrid