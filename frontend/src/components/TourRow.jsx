import { Link } from 'react-router-dom'
import FavButton from './FavButton'
import PeriodStatus from './PeriodStatus'
import Rating from './reviews/Rating'
import Thumb from './Thumb'

export default function TourRow({ tour }) {
  return (
    <li className="row">
      <Link to={`/place/${tour.contentid}`} className="open">
        <div className="row-region">{tour.region}</div>
        <div className="nm disp">{tour.title}</div>
        <p className="clamp row-overview">{tour.overview}</p>
        <div className="row-meta">
          <span className="chip">{tour.typeName}</span>
          {tour.period && (
            <span className="period">
              <PeriodStatus status={tour.period.status} />
              {tour.period.text}
            </span>
          )}
          <Rating tour={tour} />
        </div>
      </Link>
      <div className="stub">
        <span className="notch n1" />
        <span className="notch n2" />
        <Thumb tour={tour} />
        <FavButton tour={tour} />
      </div>
    </li>
  )
}
