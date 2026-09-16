

function PipelineCard({status,count}) {
  return (
    <div className="pipeline-card">
      <h3>{status}</h3>
      <p>{count}</p>
    </div>
  )
}

export default PipelineCard

