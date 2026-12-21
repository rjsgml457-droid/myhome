import { Link } from 'react-router-dom'
import FavButton from './FavButton'
import Thumb from './Thumb'

export default function TourRow({ tour }) {
  return (
    <li className="row">
      <Link to={`/place/${tour.contentid}`} className="open">
        <div className="row-region">{tour.region}</div>
        <div className="nm disp">{tour.title}</div>
        <p className="clamp row-overview">{tour.overview}</p>
        <span className="chip">{tour.typeName}</span>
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
