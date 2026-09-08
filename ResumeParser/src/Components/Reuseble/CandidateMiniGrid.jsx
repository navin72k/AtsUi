import { useEffect, useState } from 'react'
import axios from 'axios'
import serviceconf from '../../config'

function CandidateGrid({ jobId, status, token, toast, refreshKey, onStatusChanged, onLoaded }) {
    const [candidates, setCandidates] = useState([])
    const [loading, setLoading] = useState(false)
    const [updatingId, setUpdatingId] = useState(null)

    // Where each stage advances to. The label is the destination stage, and the
    // id is what ChangeApplicationStatus expects for it. A stage that is absent
    // falls back to Inprogress; one mapped to null offers no advance at all.
    const primaryActions = {
        Stagged: { id: 1, label: "Inprogress" },
        Inprogress: { id: 2, label: "Shortlist" },
        Shortlist: { id: 4, label: "Interview" },
        "Interview Process": null,
        "Move To Hr Process": { id: 6, label: "Offer Letter Release" }
    }
    const primaryAction = Object.hasOwn(primaryActions, status)
        ? primaryActions[status]
        : { id: 1, label: "Inprogress" }

    useEffect(() => {
        if (!jobId || !status) return

        setLoading(true)
        axios.get(serviceconf.api.baseURL + serviceconf.api.endpoints.GetJobAppByJbIdAndSt, {
            headers: { 'Authorization': `Bearer ${token}` },
            params: { jobid: jobId, status: status }
        })
        .then((res) => {
            const data = Array.isArray(res.data) ? res.data : [res.data]
            const rows = res.data ? data : []
            setCandidates(rows)
            // These rows are the truth for this stage, so report the real total
            // rather than leaving the chip to the summary endpoint alone.
            onLoaded?.(rows.length)
        })
        .catch((err) => {
            toast.error("Failed to load candidate list.")
            console.error(err)
        })
        .finally(() => {
            setLoading(false)
        })
    }, [jobId, status, token, refreshKey, onLoaded])

    const changeStatus = async (candidate, statusId, statusName) => {
        const applicationId = candidate["Job Application Id"]

        if (applicationId == null) {
            toast.error("Job application ID is missing.")
            return
        }

        setUpdatingId(applicationId)
        try {
            await axios.put(
                serviceconf.api.baseURL + serviceconf.api.endpoints.ChangeApplicationStatus,
                null,
                {
                    headers: { Authorization: `Bearer ${token}` },
                    params: { id: applicationId, status: statusId }
                }
            )
            toast.success(`Application moved to ${statusName}.`)
            onStatusChanged?.()
        } catch (err) {
            const errorData = err.response?.data
            const message = errorData?.errors
                ? Object.values(errorData.errors).flat().join(", ")
                : typeof errorData === "string"
                    ? errorData
                    : `Failed to move application to ${statusName}.`
            toast.error(message)
        } finally {
            setUpdatingId(null)
        }
    }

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
                                <th className="px-4 py-3 text-center">Resume Score</th>
                                <th className="px-4 py-3 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 text-gray-700">
                            {candidates.map((candidate, idx) => (
                                <tr key={candidate["Job Application Id"] || idx} className="hover:bg-gray-50 transition">
                                    <td className="px-4 py-3 font-medium">{candidate.name || 'N/A'}</td>
                                    <td className="px-4 py-3">{candidate.email || 'N/A'}</td>
                                    <td className="px-4 py-3">{candidate["Applied Date"] || 'N/A'}</td>
                                    <td className="px-4 py-3 text-center">{candidate["Resume Score"]}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex justify-center gap-2">
                                            {primaryAction && (
                                                <button
                                                    type="button"
                                                    disabled={updatingId === candidate["Job Application Id"]}
                                                    onClick={() => changeStatus(candidate, primaryAction.id, primaryAction.label)}
                                                    className="px-3 py-1.5 rounded-md bg-amber-500 text-white font-semibold hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
                                                >
                                                    {primaryAction.label}
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                disabled={updatingId === candidate["Job Application Id"]}
                                                onClick={() => changeStatus(candidate, 3, "Reject")}
                                                className="px-3 py-1.5 rounded-md bg-red-600 text-white font-semibold hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
                                            >
                                                Reject
                                            </button>
                                        </div>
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
