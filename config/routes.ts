export default [
    {
        path: '/user',
        layout: false,
        routes: [
            {
                path: '/user/login',
                layout: false,
                name: 'login',
                component: './user/Login',
            },
            {
                path: '/user',
                redirect: '/user/login',
            },
        ],
    },

    
    {
        path: '/dashboard',
        name: 'Dashboard',
        component: './TrangChu',
        icon: 'HomeOutlined',
    },
    {
        path: '/gioi-thieu',
        name: 'About',
        component: './TienIch/GioiThieu',
        hideInMenu: true,
    },
    {
        path: '/random-user',
        name: 'RandomUser',
        component: './RandomUser',
        icon: 'ArrowsAltOutlined',
    },
    {
        path: '/todo-list',
        name: 'TodoList',
        icon: 'OrderedListOutlined',
        component: './TodoList',
    },

    
    {
        name: 'Quản lý sản phẩm',  
        path: '/product-list',  
        component: './ProductList',
        icon: 'TableOutlined',    
    },

    {
		name: 'Quản lý Bán hàng',
		path: '/order-management',
		component: './OrderManagement',
		icon: 'ShopOutlined',
   },
    
    {
        path: '/notification',
        routes: [
            // ...
        ],
        layout: false,
        hideInMenu: true,
    },
    {
        path: '/',
        redirect: '/dashboard', 
    },
    {
        path: '/403',
        component: './exception/403/403Page',
        layout: false,
    },
    {
        path: '/hold-on',
        component: './exception/DangCapNhat',
        layout: false,
    },
    {
        component: './exception/404',
    },
];