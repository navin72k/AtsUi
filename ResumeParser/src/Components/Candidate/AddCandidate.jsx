import { useState, useEffect, useMemo, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useToast, ToastContainer } from '../Reuseble/Toast';
import { useAuthGuard } from '../Reuseble/UserAuthGuard';
import Debounce from "../Reuseble/Debounce";
import DataGrid from '../Reuseble/DataGrid';
import axios from "axios";
import ServerConfig from "../../../ServierConfig/ServierConfig.json";

function AddCandidate(){
    return(
        <>
        <h1>Hii</h1>
        </>
    )
}
export default AddCandidate;