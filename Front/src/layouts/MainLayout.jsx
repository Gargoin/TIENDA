import {Outlet} from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";


function MainLayout() {
    return (
        <div className="site-layout">
            <Header/>
            <Navbar/>
            <div className="site-content"><Outlet/></div>
            <Footer/>
        </div>
    )
}

export default MainLayout;
