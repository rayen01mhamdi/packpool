package com.packpool.api.common.api;

import graphql.GraphQLError;
import graphql.GraphqlErrorBuilder;
import java.util.Map;
import org.springframework.graphql.data.method.annotation.GraphQlExceptionHandler;
import org.springframework.web.bind.annotation.ControllerAdvice;

@ControllerAdvice
public class GraphQlErrorHandler {

    @GraphQlExceptionHandler
    public GraphQLError handle(ApiException exception) {
        return GraphqlErrorBuilder.newError()
                .message(exception.getMessage())
                .extensions(Map.of("code", exception.getCode()))
                .build();
    }
}
